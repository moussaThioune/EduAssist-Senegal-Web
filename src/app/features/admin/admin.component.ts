import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { from, of } from 'rxjs';
import { concatMap, map } from 'rxjs/operators';
import { AdminService } from '../../core/services/admin.service';
import {
  Course, Lesson, Exercise, AdminStats, ExerciseCategory,
  CreateCourseRequest, CreateLessonRequest, CreateExerciseRequest,
  SchoolLevel, Difficulty
} from '../../core/models/models';

type AdminView = 'dashboard' | 'courses' | 'course-detail' | 'lesson-detail';

interface ExerciseDraft extends CreateExerciseRequest {}
interface LessonDraft extends CreateLessonRequest { videoUrl?: string; exercises: ExerciseDraft[]; }

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styles: [`
    .admin-modal { position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:3000;display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto }
    .admin-modal-box { background:var(--card);border-radius:16px;width:100%;max-width:660px;box-shadow:0 20px 60px rgba(0,0,0,0.3);display:flex;flex-direction:column;max-height:90vh }
    .modal-head { padding:18px 24px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;flex-shrink:0 }
    .modal-body { padding:24px;overflow-y:auto;flex:1 }
    .modal-foot { padding:16px 24px;border-top:1px solid var(--border);display:flex;justify-content:flex-end;gap:10px;flex-shrink:0 }
    .fl { display:flex;flex-direction:column;gap:14px }
    .fl2 { display:grid;grid-template-columns:1fr 1fr;gap:12px }
    .fl3 { display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px }
    label.lbl { font-size:0.82rem;font-weight:600;color:var(--text);display:block;margin-bottom:5px }
    .inp { width:100%;padding:10px 14px;border:1.5px solid var(--border);border-radius:10px;font-family:inherit;font-size:0.875rem;color:var(--text);background:var(--bg);outline:none;transition:border-color .2s;box-sizing:border-box }
    .inp:focus { border-color:var(--primary);background:var(--card) }
    .btn-primary { padding:10px 22px;background:linear-gradient(135deg,var(--primary),var(--secondary));color:white;border:none;border-radius:10px;cursor:pointer;font-family:inherit;font-weight:600;font-size:0.875rem }
    .btn-cancel { padding:10px 18px;background:var(--bg);border:1px solid var(--border);color:var(--text);border-radius:10px;cursor:pointer;font-family:inherit }
    .btn-sm { padding:5px 10px;border-radius:7px;cursor:pointer;font-size:0.78rem;border:1px solid var(--border);background:var(--bg);color:var(--text) }
    .btn-danger-sm { padding:5px 10px;border-radius:7px;cursor:pointer;font-size:0.78rem;border:1px solid #fecaca;background:#fee2e2;color:#991b1b }
    .btn-blue-sm { padding:5px 10px;border-radius:7px;cursor:pointer;font-size:0.78rem;border:1px solid #bfdbfe;background:#eff6ff;color:#1d4ed8;font-weight:600 }
    .row-item { padding:12px 16px;display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--border) }
    .row-item:last-child { border-bottom:none }
    .check-row { display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--bg);border-radius:8px;cursor:pointer }
    .opt-btn { flex:1;padding:11px;border-radius:10px;cursor:pointer;font-family:inherit;font-weight:700;font-size:0.9rem;border:2px solid;transition:all .15s;background:var(--bg) }
    .notif { padding:10px 16px;border-radius:8px;font-size:0.85rem;display:flex;align-items:center;gap:8px;margin-bottom:14px }
  `],
  template: `
<div class="animate-fade-in">

  <!-- ===== HEADER ===== -->
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;flex-wrap:wrap;gap:10px">
    <div>
      <h1 class="page-title">🛡️ Administration</h1>
      <p class="page-subtitle">Gestion des cours, leçons et exercices</p>
    </div>
    <div style="display:flex;gap:6px">
      <button class="btn-cancel" (click)="goTo('dashboard')" [style.background]="view==='dashboard'?'var(--primary)':undefined" [style.color]="view==='dashboard'?'white':undefined">
        📊 Dashboard
      </button>
      <button class="btn-cancel" (click)="loadCourses()" [style.background]="view!='dashboard'?'var(--primary)':undefined" [style.color]="view!='dashboard'?'white':undefined">
        📚 Cours
      </button>
    </div>
  </div>

  <!-- Notification -->
  <div *ngIf="notif" class="notif" [style.background]="notifOk?'#d1fae5':'#fee2e2'" [style.color]="notifOk?'#065f46':'#991b1b'">
    <i class="bi" [class.bi-check-circle-fill]="notifOk" [class.bi-exclamation-circle-fill]="!notifOk"></i>
    {{ notif }}
  </div>

  <!-- ===== DASHBOARD ===== -->
  <div *ngIf="view==='dashboard'">
    <div class="row g-3 mb-4">
      <div class="col-6 col-md-3"><div class="stat-card"><div class="stat-icon" style="background:#eff6ff;color:#1d4ed8">👥</div><div><div class="stat-value">{{stats?.totalUsers||0}}</div><div class="stat-label">Utilisateurs</div></div></div></div>
      <div class="col-6 col-md-3"><div class="stat-card"><div class="stat-icon" style="background:#d1fae5;color:#065f46">📚</div><div><div class="stat-value">{{stats?.totalCourses||0}}</div><div class="stat-label">Cours</div></div></div></div>
      <div class="col-6 col-md-3"><div class="stat-card"><div class="stat-icon" style="background:#fef3c7;color:#92400e">📖</div><div><div class="stat-value">{{stats?.totalLessons||0}}</div><div class="stat-label">Leçons</div></div></div></div>
      <div class="col-6 col-md-3"><div class="stat-card"><div class="stat-icon" style="background:#ede9fe;color:#5b21b6">💬</div><div><div class="stat-value">{{stats?.totalMessages||0}}</div><div class="stat-label">Messages IA</div></div></div></div>
    </div>
    <div class="edu-card" style="padding:28px;text-align:center">
      <div style="font-size:2.5rem;margin-bottom:12px">📚</div>
      <h3 style="font-weight:700;margin:0 0 8px">Gérer le contenu</h3>
      <p style="color:var(--muted);margin:0 0 16px">Crée et modifie les cours, leçons et exercices</p>
      <button class="btn-primary" (click)="loadCourses()">Gérer les cours →</button>
    </div>
  </div>

  <!-- ===== LISTE COURS ===== -->
  <div *ngIf="view==='courses'">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px">
      <h2 style="font-size:1rem;font-weight:700;margin:0">📚 Cours ({{courses.length}})</h2>
      <button class="btn-primary" (click)="openModal('course', null)">
        <i class="bi bi-plus-lg me-1"></i> Nouveau cours
      </button>
    </div>
    <div *ngIf="loading" class="text-center py-4"><div class="edu-spinner mx-auto"></div></div>
    <div *ngIf="!loading" class="edu-card">
      <div *ngIf="courses.length===0" class="empty-state" style="padding:40px"><i class="bi bi-collection"></i><h5>Aucun cours</h5><p>Crée ton premier cours !</p></div>
      <div *ngFor="let c of courses" class="row-item">
        <div style="width:38px;height:38px;border-radius:9px;background:linear-gradient(135deg,var(--primary),var(--secondary));display:flex;align-items:center;justify-content:center;font-size:1.1rem;flex-shrink:0">{{emoji(c.subject)}}</div>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:0.875rem;color:var(--text)">{{c.title}}</div>
          <div style="font-size:0.72rem;color:var(--muted)">{{c.subject}} · {{lvl(c.level)}} · {{diff(c.difficulty)}} · {{c.totalLessons}} leçon(s)</div>
        </div>
        <span style="padding:3px 9px;border-radius:20px;font-size:0.68rem;font-weight:700;flex-shrink:0"
          [style.background]="c.published?'#d1fae5':'#fef3c7'"
          [style.color]="c.published?'#065f46':'#92400e'">
          {{c.published?'✅ Publié':'⏳ Brouillon'}}
        </span>
        <div style="display:flex;gap:5px;flex-shrink:0">
          <button class="btn-blue-sm" (click)="openCourseDetail(c)"><i class="bi bi-journal-text me-1"></i>Leçons</button>
          <button class="btn-sm" (click)="openModal('course', c)"><i class="bi bi-pencil"></i></button>
          <button class="btn-danger-sm" (click)="confirmDelete('course', c.id, c.title)"><i class="bi bi-trash"></i></button>
        </div>
      </div>
    </div>
  </div>

  <!-- ===== LEÇONS DU COURS ===== -->
  <div *ngIf="view==='course-detail' && selCourse">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:0.875rem;flex-wrap:wrap">
      <button (click)="loadCourses()" style="background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;gap:4px"><i class="bi bi-arrow-left"></i> Cours</button>
      <span style="color:var(--border)">›</span>
      <span style="font-weight:700;color:var(--text)">{{selCourse.title}}</span>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px">
      <h2 style="font-size:1rem;font-weight:700;margin:0">📖 Leçons ({{lessons.length}})</h2>
      <button class="btn-primary" (click)="openModal('lesson', null)"><i class="bi bi-plus-lg me-1"></i> Nouvelle leçon</button>
    </div>
    <div *ngIf="loading" class="text-center py-4"><div class="edu-spinner mx-auto"></div></div>
    <div *ngIf="!loading" class="edu-card">
      <div *ngIf="lessons.length===0" class="empty-state" style="padding:32px"><i class="bi bi-journal-x"></i><h5>Aucune leçon</h5></div>
      <div *ngFor="let l of lessons; let i=index" class="row-item">
        <div style="width:30px;height:30px;border-radius:50%;background:var(--primary);color:white;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.8rem;flex-shrink:0">{{i+1}}</div>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:0.875rem;color:var(--text)">{{l.title}}</div>
          <div style="font-size:0.72rem;color:var(--muted)">{{lessonType(l.type)}} · {{l.durationMinutes}} min · {{l.exercises?.length||0}}/{{maxExercises}} exercice(s)</div>
        </div>
        <div style="display:flex;gap:5px;flex-shrink:0">
          <button class="btn-blue-sm" (click)="openLessonDetail(l)"><i class="bi bi-puzzle me-1"></i>Exercices</button>
          <button class="btn-sm" (click)="openModal('lesson', l)"><i class="bi bi-pencil"></i></button>
          <button class="btn-danger-sm" (click)="confirmDelete('lesson', l.id, l.title)"><i class="bi bi-trash"></i></button>
        </div>
      </div>
    </div>
  </div>

  <!-- ===== EXERCICES DE LA LEÇON ===== -->
  <div *ngIf="view==='lesson-detail' && selLesson">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:0.875rem;flex-wrap:wrap">
      <button (click)="openCourseDetail(selCourse!)" style="background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;gap:4px"><i class="bi bi-arrow-left"></i> Leçons</button>
      <span style="color:var(--border)">›</span>
      <span style="font-weight:700;color:var(--text)">{{selLesson.title}}</span>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px">
      <h2 style="font-size:1rem;font-weight:700;margin:0">🧠 Exercices ({{selLesson.exercises?.length||0}}/{{maxExercises}})</h2>
      <div style="display:flex;gap:6px">
        <label class="btn-sm" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;margin:0">
          <i class="bi bi-upload"></i> Importer un fichier
          <input type="file" accept=".csv,.json" style="display:none" (change)="onImportToLesson($event)">
        </label>
        <button class="btn-primary" (click)="openModal('exercise', null)" [disabled]="(selLesson.exercises?.length||0) >= maxExercises">
          <i class="bi bi-plus-lg me-1"></i> Nouvel exercice
        </button>
      </div>
    </div>
    <p style="font-size:0.7rem;color:var(--muted);margin:-4px 0 14px">
      Fichier CSV ou JSON contenant plusieurs quiz/exercices.
      <a href="javascript:void(0)" (click)="downloadTemplate()" style="color:var(--primary)">Télécharger un modèle CSV</a>
    </p>
    <p *ngIf="(selLesson.exercises?.length||0) >= maxExercises" style="font-size:0.8rem;color:var(--muted);margin:-8px 0 14px">
      ⚠️ Limite de {{maxExercises}} exercices par leçon atteinte.
    </p>
    <div style="display:flex;flex-direction:column;gap:10px">
      <div *ngFor="let ex of selLesson.exercises; let i=index" class="edu-card" style="padding:16px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div style="flex:1">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
              <span style="background:linear-gradient(135deg,var(--primary),var(--secondary));color:white;padding:2px 9px;border-radius:20px;font-size:0.68rem;font-weight:700">Q{{i+1}}</span>
              <span style="background:var(--bg);border:1px solid var(--border);padding:2px 8px;border-radius:20px;font-size:0.68rem;color:var(--muted)">{{ex.type}}</span>
              <span style="padding:2px 8px;border-radius:20px;font-size:0.68rem;font-weight:600"
                [style.background]="ex.category==='CONSOLIDATION'?'#ede9fe':'#dbeafe'"
                [style.color]="ex.category==='CONSOLIDATION'?'#5b21b6':'#1e40af'">
                {{ex.category==='CONSOLIDATION'?'🔄 Consolidation':'🎯 Application'}}
              </span>
              <span style="background:#fef3c7;color:#92400e;padding:2px 8px;border-radius:20px;font-size:0.68rem;font-weight:600">{{ex.points}} pts</span>
            </div>
            <p style="font-weight:600;color:var(--text);margin:0 0 8px;font-size:0.875rem">{{ex.question}}</p>
            <!-- Options QCM -->
            <div *ngIf="ex.type==='QCM'||ex.type==='TRUE_FALSE'" style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px">
              <span *ngFor="let o of ex.options" style="padding:3px 10px;border-radius:6px;font-size:0.75rem"
                [style.background]="ex.correctAnswer===o?'#d1fae5':'var(--bg)'"
                [style.color]="ex.correctAnswer===o?'#065f46':'var(--text)'"
                [style.border]="ex.correctAnswer===o?'1.5px solid #6ee7b7':'1px solid var(--border)'"
                [style.fontWeight]="ex.correctAnswer===o?'700':'400'">
                {{ex.correctAnswer===o?'✅ ':''}}{{o}}
              </span>
            </div>
            <!-- Réponse courte -->
            <div *ngIf="ex.type==='SHORT_ANSWER'||ex.type==='FILL_BLANK'" style="background:#d1fae5;color:#065f46;padding:5px 12px;border-radius:6px;font-size:0.78rem;font-weight:600;margin-bottom:6px;display:inline-block">
              ✅ {{ex.correctAnswer}}
            </div>
            <div *ngIf="ex.explanation" style="background:#eff6ff;color:#1e40af;padding:7px 12px;border-radius:7px;font-size:0.78rem;border-left:3px solid var(--primary)">
              💡 {{ex.explanation}}
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-shrink:0">
            <button class="btn-sm" (click)="openModal('exercise', ex)"><i class="bi bi-pencil"></i></button>
            <button class="btn-danger-sm" (click)="confirmDelete('exercise', ex.id, 'cet exercice')"><i class="bi bi-trash"></i></button>
          </div>
        </div>
      </div>
      <div *ngIf="!selLesson.exercises?.length" class="empty-state edu-card"><i class="bi bi-puzzle"></i><h5>Aucun exercice</h5><p>Ajoute des exercices pour évaluer les élèves</p></div>
    </div>
  </div>

</div>

<!-- ===== MODAL ===== -->
<div class="admin-modal" *ngIf="modalOpen" (click)="onModalBg($event)">
  <div class="admin-modal-box" (click)="$event.stopPropagation()">

    <div class="modal-head">
      <h3 style="margin:0;font-size:1rem;font-weight:700">{{modalTitle}}</h3>
      <button (click)="modalOpen=false" style="background:none;border:none;cursor:pointer;font-size:1.5rem;color:var(--muted);line-height:1;padding:0">×</button>
    </div>

    <!-- ====== FORMULAIRE COURS ====== -->
    <div class="modal-body" *ngIf="modalType==='course'">
      <div class="fl">
        <div>
          <label class="lbl">Titre du cours *</label>
          <input class="inp" [(ngModel)]="cf.title" placeholder="Ex : Les équations du premier degré">
        </div>
        <div>
          <label class="lbl">Description *</label>
          <textarea class="inp" [(ngModel)]="cf.description" rows="3" placeholder="Décris le contenu du cours…"></textarea>
        </div>
        <div class="fl2">
          <div>
            <label class="lbl">Matière *</label>
            <select class="inp" [(ngModel)]="cf.subject">
              <option value="">— Choisir —</option>
              <option *ngFor="let s of subjectsList" [value]="s">{{s}}</option>
            </select>
          </div>
          <div>
            <label class="lbl">Niveau *</label>
            <select class="inp" [(ngModel)]="cf.level">
              <option value="">— Choisir —</option>
              <option *ngFor="let l of levelsList" [value]="l.v">{{l.n}}</option>
            </select>
          </div>
        </div>
        <div class="fl2">
          <div>
            <label class="lbl">Difficulté</label>
            <select class="inp" [(ngModel)]="cf.difficulty">
              <option value="EASY">⭐ Facile</option>
              <option value="MEDIUM">⭐⭐ Intermédiaire</option>
              <option value="HARD">⭐⭐⭐ Difficile</option>
            </select>
          </div>
          <div>
            <label class="lbl">Durée (minutes)</label>
            <input class="inp" type="number" [(ngModel)]="cf.durationMinutes" min="5" max="300">
          </div>
        </div>
        <label class="check-row">
          <input type="checkbox" [(ngModel)]="cf.published" style="width:16px;height:16px">
          <span style="font-size:0.875rem;font-weight:600;color:var(--text)">Publier (visible par les élèves)</span>
        </label>

        <!-- ====== LEÇONS / QUIZ / EXERCICES DU COURS ====== -->
        <div style="border-top:1px solid var(--border);padding-top:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <label class="lbl" style="margin:0">📖 Leçons, quiz &amp; exercices <span style="font-weight:400;color:var(--muted)">(optionnel)</span></label>
            <button type="button" class="btn-sm" (click)="addLessonDraft()"><i class="bi bi-plus-lg me-1"></i>Ajouter une leçon</button>
          </div>

          <div *ngFor="let ld of lessonDrafts; let li=index" class="edu-card" style="padding:12px;margin-bottom:12px;border:1px solid var(--border)">
            <div style="display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap">
              <input class="inp" [(ngModel)]="ld.title" placeholder="Titre de la leçon *" style="flex:1;min-width:160px">
              <select class="inp" [(ngModel)]="ld.type" style="max-width:170px">
                <option value="TEXT">📄 Texte</option>
                <option value="VIDEO">🎬 Vidéo</option>
                <option value="QUIZ">❓ Quiz</option>
                <option value="TEST">🧪 Test</option>
                <option value="EXERCISE">✏️ Exercices</option>
              </select>
              <button type="button" class="btn-danger-sm" (click)="removeLessonDraft(li)"><i class="bi bi-trash"></i></button>
            </div>
            <textarea class="inp" [(ngModel)]="ld.content" rows="2" style="font-size:0.8rem;font-family:monospace;margin-bottom:10px"
              placeholder="Contenu Markdown de la leçon (optionnel)"></textarea>

            <!-- Quiz / exercices de la leçon -->
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px">
              <span style="font-size:0.78rem;font-weight:700;color:var(--muted)">🧠 Quiz &amp; exercices ({{ld.exercises.length}}/{{maxExercises}})</span>
              <div style="display:flex;gap:6px">
                <label class="btn-sm" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;margin:0">
                  <i class="bi bi-upload"></i> Importer un fichier
                  <input type="file" accept=".csv,.json" style="display:none" (change)="onImportFile($event, ld)">
                </label>
                <button type="button" class="btn-sm" (click)="addExerciseDraft(ld)" [disabled]="ld.exercises.length>=maxExercises"><i class="bi bi-plus-lg me-1"></i>Exercice</button>
              </div>
            </div>
            <p style="font-size:0.7rem;color:var(--muted);margin:-4px 0 8px">
              Fichier CSV ou JSON contenant plusieurs quiz/exercices.
              <a href="javascript:void(0)" (click)="downloadTemplate()" style="color:var(--primary)">Télécharger un modèle CSV</a>
            </p>

            <div *ngFor="let ex of ld.exercises; let ei=index" style="border:1px solid var(--border);border-radius:8px;padding:10px;margin-bottom:8px;background:var(--bg)">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <span style="font-size:0.75rem;font-weight:700;color:var(--muted)">Exercice {{ei+1}}</span>
                <button type="button" class="btn-danger-sm" (click)="removeExerciseDraft(ld, ei)"><i class="bi bi-trash"></i></button>
              </div>

              <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap">
                <button type="button" class="btn-sm"
                  [style.background]="ex.category==='APPLICATION'?'#dbeafe':'var(--bg)'"
                  [style.color]="ex.category==='APPLICATION'?'#1e40af':'var(--text)'"
                  [style.border-color]="ex.category==='APPLICATION'?'#93c5fd':'var(--border)'"
                  (click)="ex.category='APPLICATION'">🎯 Application</button>
                <button type="button" class="btn-sm"
                  [style.background]="ex.category==='CONSOLIDATION'?'#ede9fe':'var(--bg)'"
                  [style.color]="ex.category==='CONSOLIDATION'?'#5b21b6':'var(--text)'"
                  [style.border-color]="ex.category==='CONSOLIDATION'?'#c4b5fd':'var(--border)'"
                  (click)="ex.category='CONSOLIDATION'">🔄 Consolidation</button>
                <select class="inp" [(ngModel)]="ex.type" (ngModelChange)="changeDraftExType(ex)" style="max-width:170px;font-size:0.8rem;padding:7px 10px">
                  <option value="QCM">📋 QCM (4 choix)</option>
                  <option value="TRUE_FALSE">✔️ Vrai / Faux</option>
                  <option value="SHORT_ANSWER">✏️ Réponse courte</option>
                  <option value="FILL_BLANK">🔤 Texte à trous</option>
                </select>
              </div>

              <textarea class="inp" [(ngModel)]="ex.question" rows="2" style="font-size:0.82rem;margin-bottom:8px" placeholder="Question *"></textarea>

              <!-- QCM -->
              <div *ngIf="ex.type==='QCM'" style="margin-bottom:8px">
                <div *ngFor="let opt of ex.options; let oi=index" style="display:flex;gap:6px;margin-bottom:6px;align-items:center">
                  <input class="inp" [(ngModel)]="ex.options[oi]" [placeholder]="'Option '+'ABCD'[oi]" style="flex:1;font-size:0.8rem;padding:7px 10px">
                  <button type="button" (click)="ex.correctAnswer=ex.options[oi]" title="Correct"
                    style="padding:5px 9px;border-radius:8px;cursor:pointer;font-size:0.85rem;border:1px solid"
                    [style.background]="ex.correctAnswer===opt&&opt?'#d1fae5':'var(--card)'"
                    [style.border-color]="ex.correctAnswer===opt&&opt?'#6ee7b7':'var(--border)'"
                    [style.color]="ex.correctAnswer===opt&&opt?'#065f46':'var(--muted)'">✅</button>
                </div>
                <p *ngIf="!ex.correctAnswer" style="font-size:0.72rem;color:#f59e0b;margin:4px 0 0">⚠️ Aucune bonne réponse sélectionnée</p>
              </div>

              <!-- Vrai / Faux -->
              <div *ngIf="ex.type==='TRUE_FALSE'" style="display:flex;gap:8px;margin-bottom:8px">
                <button type="button" class="opt-btn" style="padding:8px"
                  [style.border-color]="ex.correctAnswer==='Vrai'?'#6ee7b7':'var(--border)'"
                  [style.background]="ex.correctAnswer==='Vrai'?'#d1fae5':'var(--card)'"
                  [style.color]="ex.correctAnswer==='Vrai'?'#065f46':'var(--text)'"
                  (click)="ex.correctAnswer='Vrai';ex.options=['Vrai','Faux']">✅ Vrai</button>
                <button type="button" class="opt-btn" style="padding:8px"
                  [style.border-color]="ex.correctAnswer==='Faux'?'#fca5a5':'var(--border)'"
                  [style.background]="ex.correctAnswer==='Faux'?'#fee2e2':'var(--card)'"
                  [style.color]="ex.correctAnswer==='Faux'?'#991b1b':'var(--text)'"
                  (click)="ex.correctAnswer='Faux';ex.options=['Vrai','Faux']">❌ Faux</button>
              </div>

              <!-- Réponse courte / Texte à trous -->
              <div *ngIf="ex.type==='SHORT_ANSWER'||ex.type==='FILL_BLANK'" style="margin-bottom:8px">
                <input class="inp" [(ngModel)]="ex.correctAnswer" style="font-size:0.8rem;padding:7px 10px"
                  [placeholder]="ex.type==='FILL_BLANK'?'Réponse correcte (ex: photosynthèse)':'Réponse correcte (ex: 42)'">
                <p style="font-size:0.7rem;color:var(--muted);margin:4px 0 0" *ngIf="ex.type==='FILL_BLANK'">Utilise ___ dans la question pour marquer les blancs</p>
              </div>

              <textarea class="inp" [(ngModel)]="ex.explanation" rows="2" style="font-size:0.8rem;margin-bottom:8px" placeholder="Correction / explication *"></textarea>
              <input class="inp" type="number" [(ngModel)]="ex.points" min="5" max="100" style="max-width:100px;font-size:0.8rem;padding:7px 10px" placeholder="Points">
            </div>
            <p *ngIf="!ld.exercises.length" style="font-size:0.75rem;color:var(--muted);margin:0">Aucun quiz/exercice pour cette leçon</p>
          </div>
          <p *ngIf="!lessonDrafts.length" style="font-size:0.8rem;color:var(--muted);margin:0">Tu peux ajouter directement les leçons, quiz et exercices de ce cours, ou le faire plus tard depuis « Leçons ».</p>
        </div>

        <div *ngIf="formError" style="color:#ef4444;font-size:0.8rem;padding:6px 10px;background:#fee2e2;border-radius:6px">{{formError}}</div>
      </div>
    </div>

    <!-- ====== FORMULAIRE LEÇON ====== -->
    <div class="modal-body" *ngIf="modalType==='lesson'">
      <div class="fl">
        <div>
          <label class="lbl">Titre de la leçon *</label>
          <input class="inp" [(ngModel)]="lf.title" placeholder="Ex : Addition et soustraction des fractions">
        </div>
        <div class="fl2">
          <div>
            <label class="lbl">Type de leçon</label>
            <select class="inp" [(ngModel)]="lf.type">
              <option value="TEXT">📄 Texte Markdown</option>
              <option value="VIDEO">🎬 Vidéo</option>
              <option value="QUIZ">❓ Quiz</option>
              <option value="TEST">🧪 Test / Évaluation</option>
              <option value="EXERCISE">✏️ Exercices</option>
            </select>
          </div>
          <div>
            <label class="lbl">Durée (min)</label>
            <input class="inp" type="number" [(ngModel)]="lf.durationMinutes" min="1">
          </div>
        </div>
        <div>
          <label class="lbl">Ordre d'affichage</label>
          <input class="inp" type="number" [(ngModel)]="lf.orderIndex" min="1" style="max-width:120px">
        </div>
        <div *ngIf="lf.type==='VIDEO'">
          <label class="lbl">URL vidéo (YouTube embed)</label>
          <input class="inp" [(ngModel)]="lf.videoUrl" placeholder="https://www.youtube.com/embed/xxxxx">
        </div>
        <div>
          <label class="lbl" style="display:flex;justify-content:space-between">
            <span>Contenu Markdown *</span>
            <span style="font-weight:400;color:var(--muted);font-size:0.7rem">Supporte ## titres, **gras**, tableaux…</span>
          </label>
          <textarea class="inp" [(ngModel)]="lf.content" rows="14" style="font-family:monospace;font-size:0.82rem;resize:vertical"
            placeholder="## Introduction&#10;&#10;Dans cette leçon nous allons voir...&#10;&#10;### Définition&#10;&#10;Un **polynôme** est...&#10;&#10;| Exemple | Résultat |&#10;|---------|----------|&#10;| x+1     | degré 1  |"></textarea>
        </div>
        <div *ngIf="formError" style="color:#ef4444;font-size:0.8rem;padding:6px 10px;background:#fee2e2;border-radius:6px">{{formError}}</div>
      </div>
    </div>

    <!-- ====== FORMULAIRE EXERCICE ====== -->
    <div class="modal-body" *ngIf="modalType==='exercise'">
      <div class="fl">
        <div>
          <label class="lbl">Objectif de l'exercice *</label>
          <div style="display:flex;gap:10px">
            <button type="button" class="opt-btn"
              [style.border-color]="ef.category==='APPLICATION'?'#93c5fd':'var(--border)'"
              [style.background]="ef.category==='APPLICATION'?'#dbeafe':'var(--bg)'"
              [style.color]="ef.category==='APPLICATION'?'#1e40af':'var(--text)'"
              (click)="ef.category='APPLICATION'">🎯 Application</button>
            <button type="button" class="opt-btn"
              [style.border-color]="ef.category==='CONSOLIDATION'?'#c4b5fd':'var(--border)'"
              [style.background]="ef.category==='CONSOLIDATION'?'#ede9fe':'var(--bg)'"
              [style.color]="ef.category==='CONSOLIDATION'?'#5b21b6':'var(--text)'"
              (click)="ef.category='CONSOLIDATION'">🔄 Consolidation</button>
          </div>
          <p style="font-size:0.72rem;color:var(--muted);margin:4px 0 0">
            <span *ngIf="ef.category==='APPLICATION'">Pour appliquer directement la leçon (juste après le cours)</span>
            <span *ngIf="ef.category==='CONSOLIDATION'">Pour bien ancrer et réviser la leçon (renforcement)</span>
          </p>
        </div>
        <div>
          <label class="lbl">Type d'exercice *</label>
          <select class="inp" [(ngModel)]="ef.type" (ngModelChange)="changeExType()">
            <option value="QCM">📋 QCM (4 choix)</option>
            <option value="TRUE_FALSE">✔️ Vrai / Faux</option>
            <option value="SHORT_ANSWER">✏️ Réponse courte</option>
            <option value="FILL_BLANK">🔤 Texte à trous</option>
          </select>
        </div>
        <div>
          <label class="lbl">Question *</label>
          <textarea class="inp" [(ngModel)]="ef.question" rows="3" placeholder="Formule clairement la question posée à l'élève…"></textarea>
        </div>

        <!-- QCM -->
        <div *ngIf="ef.type==='QCM'">
          <label class="lbl">Options et bonne réponse *</label>
          <p style="font-size:0.75rem;color:var(--muted);margin:0 0 8px">Remplis les options puis clique ✅ pour indiquer la bonne réponse</p>
          <div *ngFor="let opt of ef.options; let i=index" style="display:flex;gap:8px;margin-bottom:8px;align-items:center">
            <div style="width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.75rem;flex-shrink:0"
              [style.background]="ef.correctAnswer===ef.options[i]&&ef.options[i]?'#d1fae5':'var(--bg)'"
              [style.color]="ef.correctAnswer===ef.options[i]&&ef.options[i]?'#065f46':'var(--muted)'">
              {{'ABCD'[i]}}
            </div>
            <input class="inp" [(ngModel)]="ef.options[i]" style="flex:1" [placeholder]="'Option ' + 'ABCD'[i]">
            <button (click)="ef.correctAnswer = ef.options[i]" title="Correct"
              style="padding:5px 9px;border-radius:8px;cursor:pointer;font-size:0.85rem;border:1px solid"
              [style.background]="ef.correctAnswer===opt&&opt?'#d1fae5':'var(--bg)'"
              [style.border-color]="ef.correctAnswer===opt&&opt?'#6ee7b7':'var(--border)'"
              [style.color]="ef.correctAnswer===opt&&opt?'#065f46':'var(--muted)'">✅</button>
          </div>
          <p *ngIf="!ef.correctAnswer" style="font-size:0.75rem;color:#f59e0b;margin:4px 0 0">⚠️ Aucune bonne réponse sélectionnée</p>
        </div>

        <!-- Vrai / Faux -->
        <div *ngIf="ef.type==='TRUE_FALSE'">
          <label class="lbl">Bonne réponse *</label>
          <div style="display:flex;gap:10px">
            <button class="opt-btn"
              [style.border-color]="ef.correctAnswer==='Vrai'?'#6ee7b7':'var(--border)'"
              [style.background]="ef.correctAnswer==='Vrai'?'#d1fae5':'var(--bg)'"
              [style.color]="ef.correctAnswer==='Vrai'?'#065f46':'var(--text)'"
              (click)="ef.correctAnswer='Vrai';ef.options=['Vrai','Faux']">✅ Vrai</button>
            <button class="opt-btn"
              [style.border-color]="ef.correctAnswer==='Faux'?'#fca5a5':'var(--border)'"
              [style.background]="ef.correctAnswer==='Faux'?'#fee2e2':'var(--bg)'"
              [style.color]="ef.correctAnswer==='Faux'?'#991b1b':'var(--text)'"
              (click)="ef.correctAnswer='Faux';ef.options=['Vrai','Faux']">❌ Faux</button>
          </div>
        </div>

        <!-- Réponse courte / Texte à trous -->
        <div *ngIf="ef.type==='SHORT_ANSWER'||ef.type==='FILL_BLANK'">
          <label class="lbl">Réponse correcte attendue *</label>
          <input class="inp" [(ngModel)]="ef.correctAnswer" [placeholder]="ef.type==='FILL_BLANK'?'Ex: photosynthèse':'Ex: 42'">
          <p style="font-size:0.72rem;color:var(--muted);margin:4px 0 0">
            <span *ngIf="ef.type==='FILL_BLANK'">Utilise ___ dans la question pour marquer les blancs</span>
            <span *ngIf="ef.type==='SHORT_ANSWER'">Comparaison insensible à la casse</span>
          </p>
        </div>

        <div>
          <label class="lbl">Explication / Correction *</label>
          <textarea class="inp" [(ngModel)]="ef.explanation" rows="3" placeholder="Explique pourquoi c'est la bonne réponse. Cette explication sera montrée après chaque réponse."></textarea>
        </div>
        <div>
          <label class="lbl">Points (défaut : 10)</label>
          <input class="inp" type="number" [(ngModel)]="ef.points" min="5" max="100" style="max-width:110px">
        </div>
        <div *ngIf="formError" style="color:#ef4444;font-size:0.8rem;padding:6px 10px;background:#fee2e2;border-radius:6px">{{formError}}</div>
      </div>
    </div>

    <div class="modal-foot">
      <button class="btn-cancel" (click)="modalOpen=false">Annuler</button>
      <button class="btn-primary" (click)="saveModal()" [disabled]="saving">
        <i *ngIf="saving" class="bi bi-arrow-clockwise me-1" style="animation:spin .8s linear infinite;display:inline-block"></i>
        {{saving ? 'Sauvegarde…' : saveBtnLabel}}
      </button>
    </div>
  </div>
</div>
  `
})
export class AdminComponent implements OnInit {
  view: AdminView = 'dashboard';
  stats: AdminStats | null = null;
  courses: Course[] = [];
  lessons: Lesson[] = [];
  selCourse: Course | null = null;
  selLesson: Lesson | null = null;
  loading = false; saving = false;
  notif = ''; notifOk = true;
  modalOpen = false;
  modalType: 'course' | 'lesson' | 'exercise' = 'course';
  modalTitle = ''; saveBtnLabel = 'Créer';
  formError = '';
  editId: number | null = null;

  // Forms
  cf: CreateCourseRequest = this.emptyCF();
  lf: CreateLessonRequest & { videoUrl?: string } = this.emptyLF();
  ef: CreateExerciseRequest = this.emptyEF();
  lessonDrafts: LessonDraft[] = [];

  maxExercises = 15;

  subjectsList = ['Mathématiques','Français','Histoire-Géographie','SVT','Physique-Chimie','Anglais','Espagnol','Philosophie','SES','NSI','EPS','Allemand'];
  levelsList = [
    {v:'SIXIEME',n:'6ème'},{v:'CINQUIEME',n:'5ème'},{v:'QUATRIEME',n:'4ème'},{v:'TROISIEME',n:'3ème'},
    {v:'SECONDE',n:'2nde'},{v:'PREMIERE',n:'1ère'},{v:'TERMINALE',n:'Terminale'}
  ];

  constructor(private svc: AdminService) {}

  ngOnInit() {
    this.svc.getStats().subscribe({ next: s => this.stats = s, error: () => {} });
  }

  goTo(v: AdminView) { this.view = v; }

  loadCourses() {
    this.view = 'courses'; this.loading = true;
    this.svc.getAllCourses().subscribe({ next: c => { this.courses = c; this.loading = false; }, error: () => this.loading = false });
  }

  openCourseDetail(c: Course | null) {
    if (!c) return;
    this.selCourse = c; this.view = 'course-detail'; this.loading = true;
    this.svc.getLessons(c.id).subscribe({ next: l => { this.lessons = l; this.loading = false; }, error: () => this.loading = false });
  }

  openLessonDetail(l: Lesson) {
    this.selLesson = { ...l, exercises: [...(l.exercises || [])] };
    this.view = 'lesson-detail';
  }

  // ===== MODAL =====
  openModal(type: 'course'|'lesson'|'exercise', item: any) {
    this.modalType = type; this.editId = item?.id || null; this.formError = '';
    const editing = !!this.editId;
    if (type === 'course') {
      this.modalTitle = editing ? '✏️ Modifier le cours' : '➕ Nouveau cours';
      this.saveBtnLabel = editing ? 'Enregistrer' : 'Créer le cours';
      this.cf = item ? { title:item.title, description:item.description, subject:item.subject, level:item.level, difficulty:item.difficulty, durationMinutes:item.durationMinutes, published:item.published||false } : this.emptyCF();
      this.lessonDrafts = [];
    } else if (type === 'lesson') {
      this.modalTitle = editing ? '✏️ Modifier la leçon' : '➕ Nouvelle leçon';
      this.saveBtnLabel = editing ? 'Enregistrer' : 'Créer la leçon';
      this.lf = item ? { title:item.title, content:item.content, orderIndex:item.orderIndex, type:item.type, videoUrl:item.videoUrl||'', durationMinutes:item.durationMinutes } : this.emptyLF();
    } else {
      this.modalTitle = editing ? '✏️ Modifier l\'exercice' : '➕ Nouvel exercice';
      this.saveBtnLabel = editing ? 'Enregistrer' : 'Créer l\'exercice';
      this.ef = item ? { question:item.question, type:item.type, options:[...(item.options||[])], correctAnswer:item.correctAnswer||'', explanation:item.explanation||'', points:item.points||10, category:item.category||'APPLICATION' } : this.emptyEF();
      if (this.ef.type === 'TRUE_FALSE' && !this.ef.options.length) this.ef.options = ['Vrai','Faux'];
    }
    this.modalOpen = true;
  }

  saveModal() {
    this.formError = '';
    if (this.modalType === 'course') this.saveCourse();
    else if (this.modalType === 'lesson') this.saveLesson();
    else this.saveExercise();
  }

  saveCourse() {
    if (!this.cf.title?.trim()) { this.formError = 'Le titre est requis'; return; }
    if (!this.cf.subject) { this.formError = 'La matière est requise'; return; }
    if (!this.cf.level) { this.formError = 'Le niveau est requis'; return; }
    const draftsError = this.validateLessonDrafts();
    if (draftsError) { this.formError = draftsError; return; }

    this.saving = true;
    const obs = this.editId ? this.svc.updateCourse(this.editId, this.cf) : this.svc.createCourse(this.cf);
    obs.subscribe({
      next: c => {
        this.courses = this.editId ? this.courses.map(x => x.id===c.id?c:x) : [c,...this.courses];
        this.showOk(this.editId ? 'Cours modifié ✅' : 'Cours créé ✅');
        this.svc.getStats().subscribe({ next: s => this.stats = s, error:()=>{} });
        const drafts = this.lessonDrafts.filter(l => l.title?.trim());
        if (drafts.length) this.saveLessonDrafts(c.id, drafts);
        else { this.modalOpen = false; this.saving = false; }
      },
      error: e => { this.formError = e.error?.message || 'Erreur serveur'; this.saving = false; }
    });
  }

  private saveLessonDrafts(courseId: number, drafts: LessonDraft[]) {
    from(drafts).pipe(
      concatMap(ld => this.svc.createLesson(courseId, {
        title: ld.title, content: ld.content || '', orderIndex: ld.orderIndex,
        type: ld.type, videoUrl: ld.videoUrl, durationMinutes: ld.durationMinutes || 15
      }).pipe(
        concatMap(lesson => {
          const exs = ld.exercises.filter(e => e.question?.trim());
          if (!exs.length) return of(lesson);
          return from(exs).pipe(
            concatMap(ex => this.svc.createExercise(lesson.id, ex)),
            map(() => lesson)
          );
        })
      ))
    ).subscribe({
      complete: () => {
        this.showOk('Leçons, quiz et exercices créés ✅');
        this.modalOpen = false; this.saving = false;
      },
      error: () => {
        this.showErr('Cours créé, mais une erreur est survenue lors de la création des leçons');
        this.modalOpen = false; this.saving = false;
      }
    });
  }

  /** Vérifie que chaque exercice "brouillon" a une question, une correction et une bonne réponse valides */
  private validateLessonDrafts(): string {
    for (const ld of this.lessonDrafts) {
      if (!ld.title?.trim()) continue;
      for (const [i, ex] of ld.exercises.entries()) {
        if (!ex.question?.trim()) continue;
        if (!ex.correctAnswer?.trim()) return `« ${ld.title} » — exercice ${i+1} : bonne réponse requise`;
        if (!ex.explanation?.trim()) return `« ${ld.title} » — exercice ${i+1} : correction/explication requise`;
        if (ex.type === 'QCM' && !ex.options.includes(ex.correctAnswer)) return `« ${ld.title} » — exercice ${i+1} : sélectionne la bonne réponse parmi les options`;
      }
    }
    return '';
  }

  addLessonDraft() {
    this.lessonDrafts.push({ title:'', content:'', orderIndex:this.lessonDrafts.length+1, type:'TEXT', videoUrl:'', durationMinutes:15, exercises:[] });
  }
  removeLessonDraft(i: number) {
    this.lessonDrafts.splice(i, 1);
    this.lessonDrafts.forEach((l, idx) => l.orderIndex = idx+1);
  }
  addExerciseDraft(ld: LessonDraft) {
    if (ld.exercises.length >= this.maxExercises) return;
    ld.exercises.push({ question:'', type:'QCM', options:['','','',''], correctAnswer:'', explanation:'', points:10, category:'APPLICATION' });
  }
  removeExerciseDraft(ld: LessonDraft, i: number) { ld.exercises.splice(i, 1); }
  changeDraftExType(ex: ExerciseDraft) {
    if (ex.type === 'QCM') ex.options = ['','','',''];
    else if (ex.type === 'TRUE_FALSE') { ex.options = ['Vrai','Faux']; ex.correctAnswer = ''; }
    else { ex.options = []; ex.correctAnswer = ''; }
  }

  // ===== Import de quiz/exercices depuis un fichier CSV / JSON =====
  private normKey(k: string): string {
    return k.normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[\s_-]+/g, '');
  }

  private normalizeKeys(o: Record<string, any>): Record<string, string> {
    const out: Record<string, string> = {};
    for (const k of Object.keys(o)) out[this.normKey(k)] = String(o[k] ?? '').trim();
    return out;
  }

  private parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ',' || c === ';') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some(f => f.trim() !== '')) rows.push(row);
        row = [];
      } else field += c;
    }
    if (field !== '' || row.length) {
      row.push(field);
      if (row.some(f => f.trim() !== '')) rows.push(row);
    }
    return rows;
  }

  private rowToExerciseDraft(obj: Record<string, string>): ExerciseDraft | null {
    const question = obj['question'] || obj['enonce'] || obj['intitule'] || '';
    if (!question.trim()) return null;

    let type = (obj['type'] || 'QCM').toUpperCase().replace(/[\s-]+/g, '_');
    if (['VRAIFAUX', 'VF', 'TRUEFALSE'].includes(type)) type = 'TRUE_FALSE';
    if (['QCM4', 'CHOIXMULTIPLE'].includes(type)) type = 'QCM';
    if (!['QCM', 'TRUE_FALSE', 'SHORT_ANSWER', 'FILL_BLANK'].includes(type)) type = 'QCM';

    let options: string[] = [];
    if (type === 'QCM') {
      for (let n = 1; n <= 6; n++) {
        const v = obj['option' + n] || obj['choix' + n] || obj['reponse' + n];
        if (v) options.push(v);
      }
      while (options.length < 2) options.push('');
    } else if (type === 'TRUE_FALSE') {
      options = ['Vrai', 'Faux'];
    }

    let correctAnswer = obj['correctanswer'] || obj['reponsecorrecte'] || obj['bonnereponse'] || obj['reponse'] || '';
    if (type === 'TRUE_FALSE') {
      const ca = correctAnswer.toLowerCase();
      correctAnswer = (ca === 'vrai' || ca === 'true' || ca === '1' || ca === 'v') ? 'Vrai' : 'Faux';
    }

    const explanation = obj['explanation'] || obj['correction'] || obj['explication'] || '';
    const points = parseInt(obj['points'] || obj['note'] || '10', 10) || 10;

    let category: ExerciseCategory = 'APPLICATION';
    const catStr = (obj['category'] || obj['categorie'] || obj['objectif'] || '').toLowerCase();
    if (catStr.startsWith('conso')) category = 'CONSOLIDATION';

    return {
      question, type: type as CreateExerciseRequest['type'],
      options, correctAnswer, explanation, points, category
    };
  }

  private parseExerciseFile(text: string, filename: string): ExerciseDraft[] {
    const drafts: ExerciseDraft[] = [];
    if (filename.toLowerCase().endsWith('.json')) {
      const data = JSON.parse(text);
      const items: any[] = Array.isArray(data) ? data : (Array.isArray(data?.exercises) ? data.exercises : []);
      for (const item of items) {
        const draft = this.rowToExerciseDraft(this.normalizeKeys(item));
        if (draft) drafts.push(draft);
      }
    } else {
      const rows = this.parseCsv(text);
      if (!rows.length) return drafts;
      const headers = rows[0].map(h => this.normKey(h));
      for (let r = 1; r < rows.length; r++) {
        const obj: Record<string, string> = {};
        headers.forEach((h, idx) => obj[h] = (rows[r][idx] ?? '').trim());
        const draft = this.rowToExerciseDraft(obj);
        if (draft) drafts.push(draft);
      }
    }
    return drafts;
  }

  onImportFile(event: Event, ld: LessonDraft) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const drafts = this.parseExerciseFile(String(reader.result || ''), file.name);
        if (!drafts.length) { this.showErr('Aucun exercice valide trouvé dans le fichier'); return; }
        const room = Math.max(0, this.maxExercises - ld.exercises.length);
        const toAdd = drafts.slice(0, room);
        ld.exercises.push(...toAdd);
        const skipped = drafts.length - toAdd.length;
        this.showOk(skipped > 0
          ? `${toAdd.length} exercice(s) importé(s) (limite de ${this.maxExercises} atteinte, ${skipped} ignoré(s))`
          : `${toAdd.length} exercice(s) importé(s) ✅`);
      } catch (e) {
        this.showErr('Fichier invalide : impossible de lire les exercices');
      } finally {
        input.value = '';
      }
    };
    reader.readAsText(file);
  }

  onImportToLesson(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.selLesson) return;
    const reader = new FileReader();
    reader.onload = () => {
      let drafts: ExerciseDraft[];
      try {
        drafts = this.parseExerciseFile(String(reader.result || ''), file.name);
      } catch (e) {
        this.showErr('Fichier invalide : impossible de lire les exercices');
        input.value = '';
        return;
      }
      if (!drafts.length) { this.showErr('Aucun exercice valide trouvé dans le fichier'); input.value = ''; return; }
      const room = Math.max(0, this.maxExercises - (this.selLesson!.exercises?.length || 0));
      const toAdd = drafts.slice(0, room);
      if (!toAdd.length) { this.showErr(`Limite de ${this.maxExercises} exercices par leçon atteinte`); input.value = ''; return; }
      this.saving = true;
      const skipped = drafts.length - toAdd.length;
      from(toAdd).pipe(
        concatMap(ex => this.svc.createExercise(this.selLesson!.id, ex))
      ).subscribe({
        next: created => { this.selLesson!.exercises = [...(this.selLesson!.exercises || []), created]; },
        error: () => { this.showErr('Erreur lors de l\'import des exercices'); this.saving = false; input.value = ''; },
        complete: () => {
          this.showOk(skipped > 0
            ? `${toAdd.length} exercice(s) importé(s) (${skipped} ignoré(s), limite atteinte)`
            : `${toAdd.length} exercice(s) importé(s) ✅`);
          this.saving = false;
          input.value = '';
        }
      });
    };
    reader.readAsText(file);
  }

  downloadTemplate() {
    const rows = [
      ['question', 'type', 'option1', 'option2', 'option3', 'option4', 'correctAnswer', 'explanation', 'points', 'category'],
      ['Quelle est la capitale du Sénégal ?', 'QCM', 'Dakar', 'Thiès', 'Saint-Louis', 'Touba', 'Dakar', 'Dakar est la capitale du Sénégal depuis 1958.', '10', 'APPLICATION'],
      ['Le Sénégal est situé en Afrique de l\'Ouest.', 'TRUE_FALSE', '', '', '', '', 'Vrai', 'Le Sénégal se trouve bien en Afrique de l\'Ouest.', '10', 'CONSOLIDATION']
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'modele_exercices.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  saveLesson() {
    if (!this.lf.title?.trim()) { this.formError = 'Le titre est requis'; return; }
    if (!this.lf.content?.trim()) { this.formError = 'Le contenu est requis'; return; }
    if (!this.selCourse) return;
    this.saving = true;
    const obs = this.editId ? this.svc.updateLesson(this.editId, this.lf) : this.svc.createLesson(this.selCourse.id, this.lf);
    obs.subscribe({
      next: l => {
        this.lessons = this.editId ? this.lessons.map(x => x.id===l.id?l:x) : [...this.lessons, l];
        this.showOk(this.editId ? 'Leçon modifiée ✅' : 'Leçon créée ✅');
        this.svc.getStats().subscribe({ next: s => this.stats = s, error:()=>{} });
        this.modalOpen = false; this.saving = false;
      },
      error: e => { this.formError = e.error?.message || 'Erreur serveur'; this.saving = false; }
    });
  }

  saveExercise() {
    if (!this.ef.question?.trim()) { this.formError = 'La question est requise'; return; }
    if (!this.ef.correctAnswer?.trim()) { this.formError = 'La bonne réponse est requise'; return; }
    if (!this.ef.explanation?.trim()) { this.formError = 'L\'explication est requise'; return; }
    if (!this.selLesson) return;
    this.saving = true;
    const obs = this.editId
      ? this.svc.updateExercise(this.selLesson.id, this.editId, this.ef)
      : this.svc.createExercise(this.selLesson.id, this.ef);
    obs.subscribe({
      next: saved => {
        if (!this.selLesson) return;
        this.selLesson.exercises = this.editId
          ? this.selLesson.exercises.map(x => x.id===saved.id?saved:x)
          : [...(this.selLesson.exercises||[]), saved];
        this.showOk(this.editId ? 'Exercice modifié ✅' : 'Exercice créé ✅');
        this.modalOpen = false; this.saving = false;
      },
      error: e => { this.formError = e.error?.message || 'Erreur serveur'; this.saving = false; }
    });
  }

  confirmDelete(type: 'course'|'lesson'|'exercise', id: number, name: string) {
    if (!confirm(`Supprimer "${name}" ? Cette action est irréversible.`)) return;
    if (type === 'course') {
      this.svc.deleteCourse(id).subscribe({ next: () => { this.courses = this.courses.filter(c => c.id!==id); this.showOk('Cours supprimé'); }, error: () => this.showErr('Erreur suppression') });
    } else if (type === 'lesson') {
      this.svc.deleteLesson(id).subscribe({ next: () => { this.lessons = this.lessons.filter(l => l.id!==id); this.showOk('Leçon supprimée'); }, error: () => this.showErr('Erreur suppression') });
    } else {
      if (!this.selLesson) return;
      this.svc.deleteExercise(this.selLesson.id, id).subscribe({
        next: () => { if (this.selLesson) this.selLesson.exercises = this.selLesson.exercises.filter(e => e.id!==id); this.showOk('Exercice supprimé'); },
        error: () => this.showErr('Erreur suppression')
      });
    }
  }

  changeExType() {
    if (this.ef.type === 'QCM') this.ef.options = ['','','',''];
    else if (this.ef.type === 'TRUE_FALSE') { this.ef.options = ['Vrai','Faux']; this.ef.correctAnswer = ''; }
    else { this.ef.options = []; this.ef.correctAnswer = ''; }
  }

  onModalBg(e: Event) { this.modalOpen = false; }

  showOk(m: string) { this.notif = m; this.notifOk = true; setTimeout(() => this.notif = '', 3500); }
  showErr(m: string) { this.notif = m; this.notifOk = false; setTimeout(() => this.notif = '', 4000); }

  emoji(s: string): string {
    const m: Record<string,string> = {'Mathématiques':'📐','Français':'📝','Histoire-Géographie':'🌍','SVT':'🧬','Physique-Chimie':'⚗️','Anglais':'🇬🇧','Espagnol':'🇪🇸','Philosophie':'💡','NSI':'💻'};
    return m[s] || '📚';
  }
  lvl(l: SchoolLevel): string { return this.levelsList.find(x=>x.v===l)?.n || l; }
  diff(d: Difficulty): string { return {EASY:'Facile',MEDIUM:'Intermédiaire',HARD:'Difficile'}[d]||d; }
  lessonType(t: string): string { return {TEXT:'📄 Texte',VIDEO:'🎬 Vidéo',QUIZ:'❓ Quiz',TEST:'🧪 Test',EXERCISE:'✏️ Exercices'}[t]||t; }

  private emptyCF(): CreateCourseRequest { return {title:'',description:'',subject:'',level:''as SchoolLevel,difficulty:'EASY',durationMinutes:30,published:false}; }
  private emptyLF(): CreateLessonRequest&{videoUrl?:string} { return {title:'',content:'',orderIndex:1,type:'TEXT',videoUrl:'',durationMinutes:15}; }
  private emptyEF(): CreateExerciseRequest { return {question:'',type:'QCM',options:['','','',''],correctAnswer:'',explanation:'',points:10,category:'APPLICATION'}; }
}
