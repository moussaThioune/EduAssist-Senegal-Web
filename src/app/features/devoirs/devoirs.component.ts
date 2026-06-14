import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DevoirService } from '../../core/services/devoir.service';
import { AuthService } from '../../core/services/auth.service';
import {
  Devoir, DevoirQuestionType, CreateDevoirRequest, CreateDevoirQuestionRequest,
  SubmissionResult, SubmissionSummary, BulkImportResult, CorrectionInput,
  User, SCHOOL_LEVELS
} from '../../core/models/models';

type DevoirView = 'list' | 'take' | 'result' | 'submissions' | 'submission-detail';
interface QuestionDraft extends CreateDevoirQuestionRequest {}

@Component({
  selector: 'app-devoirs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    .admin-modal { position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:3000;display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto }
    .admin-modal-box { background:var(--card);border-radius:16px;width:100%;max-width:700px;box-shadow:0 20px 60px rgba(0,0,0,0.3);display:flex;flex-direction:column;max-height:90vh }
    .modal-head { padding:18px 24px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;flex-shrink:0 }
    .modal-body { padding:24px;overflow-y:auto;flex:1 }
    .modal-foot { padding:16px 24px;border-top:1px solid var(--border);display:flex;justify-content:flex-end;gap:10px;flex-shrink:0 }
    .fl { display:flex;flex-direction:column;gap:14px }
    .fl2 { display:grid;grid-template-columns:1fr 1fr;gap:12px }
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
    .opt-btn { padding:9px 14px;border-radius:10px;cursor:pointer;font-family:inherit;font-weight:600;font-size:0.85rem;border:2px solid var(--border);background:var(--bg);color:var(--text) }
    .notif { padding:10px 16px;border-radius:8px;font-size:0.85rem;display:flex;align-items:center;gap:8px;margin-bottom:14px }
    .answer-row { display:flex;align-items:center;gap:8px;margin-bottom:8px;cursor:pointer;padding:9px 12px;border-radius:9px;border:1.5px solid var(--border) }
    .answer-row.sel { border-color:var(--primary);background:rgba(99,102,241,0.08) }
    .q-card { padding:16px; margin-bottom:12px }
  `],
  template: `
<div class="animate-fade-in">

  <!-- ===== HEADER ===== -->
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:10px">
    <div>
      <h1 class="page-title">{{activeTab==='examens' ? '🎓 Examens' : '📝 Devoirs'}}</h1>
      <p class="page-subtitle" *ngIf="isStudent">{{activeTab==='examens' ? 'Réponds à tes examens en ligne et obtiens ta correction' : 'Réponds aux devoirs en ligne et obtiens ta correction automatique'}}</p>
      <p class="page-subtitle" *ngIf="!isStudent">{{activeTab==='examens' ? 'Crée des examens, importe les copies des élèves et corrige-les' : 'Crée des devoirs en ligne avec correction automatique'}}</p>
    </div>
    <button *ngIf="view==='list' && !isStudent" class="btn-primary" (click)="openModal(null)">
      <i class="bi bi-plus-lg me-1"></i> {{activeTab==='examens' ? 'Nouvel examen' : 'Nouveau devoir'}}
    </button>
  </div>

  <!-- ===== ONGLETS Devoirs / Examens ===== -->
  <div *ngIf="view==='list'" style="display:flex;gap:8px;margin-bottom:16px;border-bottom:1px solid var(--border)">
    <button (click)="activeTab='devoirs'"
      style="background:none;border:none;cursor:pointer;padding:10px 4px;font-family:inherit;font-weight:700;font-size:0.875rem;border-bottom:2px solid transparent;margin-bottom:-1px"
      [style.color]="activeTab==='devoirs'?'var(--primary)':'var(--muted)'"
      [style.border-bottom-color]="activeTab==='devoirs'?'var(--primary)':'transparent'">
      📝 Devoirs
    </button>
    <button (click)="activeTab='examens'"
      style="background:none;border:none;cursor:pointer;padding:10px 4px;font-family:inherit;font-weight:700;font-size:0.875rem;border-bottom:2px solid transparent;margin-bottom:-1px"
      [style.color]="activeTab==='examens'?'var(--primary)':'var(--muted)'"
      [style.border-bottom-color]="activeTab==='examens'?'var(--primary)':'transparent'">
      🎓 Examens
    </button>
  </div>

  <!-- Notification -->
  <div *ngIf="notif" class="notif" [style.background]="notifOk?'#d1fae5':'#fee2e2'" [style.color]="notifOk?'#065f46':'#991b1b'">
    <i class="bi" [class.bi-check-circle-fill]="notifOk" [class.bi-exclamation-circle-fill]="!notifOk"></i>
    {{ notif }}
  </div>

  <!-- ===== LISTE ===== -->
  <div *ngIf="view==='list'">
    <div *ngIf="loading" class="text-center py-4"><div class="edu-spinner mx-auto"></div></div>

    <div *ngIf="!loading && !filteredDevoirs.length" class="empty-state edu-card" style="padding:40px">
      <i class="bi bi-journal-text"></i>
      <h5>{{activeTab==='examens' ? 'Aucun examen' : 'Aucun devoir'}}</h5>
      <p *ngIf="isStudent">{{activeTab==='examens' ? "Aucun examen n'est disponible pour ton niveau pour le moment." : "Aucun devoir n'est disponible pour ton niveau pour le moment."}}</p>
      <p *ngIf="!isStudent">{{activeTab==='examens' ? 'Crée ton premier examen en ligne !' : 'Crée ton premier devoir en ligne !'}}</p>
    </div>

    <!-- Vue élève : cartes -->
    <div *ngIf="!loading && isStudent" class="row g-3">
      <div class="col-12 col-md-6 col-lg-4" *ngFor="let d of filteredDevoirs">
        <div class="edu-card" style="padding:18px;height:100%;display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <span style="background:var(--bg);border:1px solid var(--border);padding:2px 9px;border-radius:20px;font-size:0.72rem;color:var(--muted)">{{d.subject}}</span>
            <span style="padding:3px 9px;border-radius:20px;font-size:0.68rem;font-weight:700"
              [style.background]="d.submissionStatus==='SUBMITTED'?'#d1fae5':'#fef3c7'"
              [style.color]="d.submissionStatus==='SUBMITTED'?'#065f46':'#92400e'">
              {{d.submissionStatus==='SUBMITTED' ? '✅ Soumis · ' + d.myScore + '/' + d.myMaxScore : '⏳ À faire'}}
            </span>
          </div>
          <h3 style="font-size:0.95rem;font-weight:700;margin:0;color:var(--text)">{{d.title}}</h3>
          <p style="font-size:0.8rem;color:var(--muted);margin:0;flex:1">{{d.description}}</p>
          <div style="font-size:0.72rem;color:var(--muted)">
            {{d.totalQuestions}} question(s) · {{d.totalPoints}} pts · {{d.durationMinutes}} min
            <span *ngIf="d.dueDate"><br>📅 À rendre avant le {{d.dueDate | date:'dd/MM/yyyy à HH:mm'}}</span>
          </div>
          <button class="btn-primary" style="margin-top:6px" (click)="d.submissionStatus==='SUBMITTED' ? openResult(d) : openTake(d)">
            {{d.submissionStatus==='SUBMITTED' ? 'Voir le résultat' : (activeTab==='examens' ? "Faire l'examen" : 'Faire le devoir')}}
          </button>
        </div>
      </div>
    </div>

    <!-- Vue prof/admin : liste -->
    <div *ngIf="!loading && !isStudent" class="edu-card">
      <div *ngFor="let d of filteredDevoirs" class="row-item">
        <div style="width:38px;height:38px;border-radius:9px;background:linear-gradient(135deg,var(--primary),var(--secondary));display:flex;align-items:center;justify-content:center;font-size:1.1rem;flex-shrink:0;color:white">{{d.exam ? '🎓' : '📝'}}</div>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:0.875rem;color:var(--text)">{{d.title}}</div>
          <div style="font-size:0.72rem;color:var(--muted)">{{d.subject}} · {{d.levelDisplayName}} · {{d.totalQuestions}} question(s) · {{d.totalPoints}} pts<span *ngIf="d.createdByName"> · par {{d.createdByName}}</span></div>
        </div>
        <span style="padding:3px 9px;border-radius:20px;font-size:0.68rem;font-weight:700;flex-shrink:0"
          [style.background]="d.published?'#d1fae5':'#fef3c7'"
          [style.color]="d.published?'#065f46':'#92400e'">
          {{d.published?'✅ Publié':'⏳ Brouillon'}}
        </span>
        <div style="display:flex;gap:5px;flex-shrink:0">
          <button class="btn-blue-sm" (click)="openSubmissions(d)"><i class="bi bi-people me-1"></i>Copies</button>
          <button class="btn-sm" (click)="openModal(d)"><i class="bi bi-pencil"></i></button>
          <button class="btn-danger-sm" (click)="confirmDelete(d)"><i class="bi bi-trash"></i></button>
        </div>
      </div>
    </div>
  </div>

  <!-- ===== FAIRE LE DEVOIR (élève) ===== -->
  <div *ngIf="view==='take' && selDevoir">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:0.875rem;flex-wrap:wrap">
      <button (click)="backToList()" style="background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;gap:4px"><i class="bi bi-arrow-left"></i> Devoirs</button>
      <span style="color:var(--border)">›</span>
      <span style="font-weight:700;color:var(--text)">{{selDevoir.title}}</span>
    </div>

    <div class="edu-card" style="padding:18px;margin-bottom:14px">
      <h2 style="font-size:1rem;font-weight:700;margin:0 0 6px">{{selDevoir.title}}</h2>
      <p style="font-size:0.85rem;color:var(--muted);margin:0">{{selDevoir.description}}</p>
      <div style="font-size:0.75rem;color:var(--muted);margin-top:6px">
        {{selDevoir.subject}} · {{selDevoir.levelDisplayName}} · {{selDevoir.totalQuestions}} question(s) · {{selDevoir.totalPoints}} pts · {{selDevoir.durationMinutes}} min
      </div>
    </div>

    <div *ngFor="let q of selDevoir.questions; let i=index" class="edu-card q-card">
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
        <span style="background:linear-gradient(135deg,var(--primary),var(--secondary));color:white;padding:2px 9px;border-radius:20px;font-size:0.68rem;font-weight:700">Q{{i+1}}</span>
        <span style="background:var(--bg);border:1px solid var(--border);padding:2px 8px;border-radius:20px;font-size:0.68rem;color:var(--muted)">{{typeLabel(q.type)}}</span>
        <span style="background:#fef3c7;color:#92400e;padding:2px 8px;border-radius:20px;font-size:0.68rem;font-weight:600">{{q.points}} pts</span>
      </div>
      <p style="font-weight:600;color:var(--text);margin:0 0 10px;font-size:0.9rem;white-space:pre-wrap">{{q.questionText}}</p>

      <!-- QCM / Vrai-Faux -->
      <div *ngIf="q.type==='QCM' || q.type==='TRUE_FALSE'">
        <div *ngFor="let opt of (q.options?.length ? q.options : ['Vrai','Faux'])" class="answer-row"
          [class.sel]="answers[q.id]===opt" (click)="answers[q.id]=opt">
          <span>{{answers[q.id]===opt ? '🔵' : '⚪'}}</span> <span style="font-size:0.875rem">{{opt}}</span>
        </div>
      </div>

      <!-- Réponse courte / Texte à trous -->
      <div *ngIf="q.type==='SHORT_ANSWER' || q.type==='FILL_BLANK'">
        <input class="inp" [(ngModel)]="answers[q.id]" placeholder="Ta réponse…">
      </div>

      <!-- Question ouverte -->
      <div *ngIf="q.type==='OPEN'">
        <textarea class="inp" [(ngModel)]="answers[q.id]" rows="4" placeholder="Rédige ta réponse…"></textarea>
      </div>
    </div>

    <div *ngIf="formError" style="color:#ef4444;font-size:0.85rem;padding:8px 12px;background:#fee2e2;border-radius:8px;margin-bottom:12px">{{formError}}</div>

    <button class="btn-primary" (click)="submit()" [disabled]="saving">
      {{saving ? 'Envoi en cours…' : 'Soumettre mes réponses'}}
    </button>
  </div>

  <!-- ===== RÉSULTAT (élève) ===== -->
  <div *ngIf="view==='result' && selDevoir && result">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:0.875rem;flex-wrap:wrap">
      <button (click)="backToList()" style="background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;gap:4px"><i class="bi bi-arrow-left"></i> Devoirs</button>
      <span style="color:var(--border)">›</span>
      <span style="font-weight:700;color:var(--text)">{{selDevoir.title}}</span>
    </div>

    <div class="edu-card" style="padding:20px;margin-bottom:14px;text-align:center">
      <div style="font-size:2rem;font-weight:800;color:var(--primary)">{{result.totalScore}} / {{result.maxScore}}</div>
      <div style="font-size:0.8rem;color:var(--muted)">Soumis le {{result.submittedAt | date:'dd/MM/yyyy à HH:mm'}}</div>
    </div>

    <ng-container *ngFor="let a of result.answers; let i=index">
      <div class="edu-card q-card">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
          <span style="background:linear-gradient(135deg,var(--primary),var(--secondary));color:white;padding:2px 9px;border-radius:20px;font-size:0.68rem;font-weight:700">Q{{i+1}}</span>
          <span style="background:var(--bg);border:1px solid var(--border);padding:2px 8px;border-radius:20px;font-size:0.68rem;color:var(--muted)">{{typeLabel(a.type)}}</span>
          <span style="padding:2px 8px;border-radius:20px;font-size:0.68rem;font-weight:700"
            [style.background]="a.score>=a.maxPoints?'#d1fae5':(a.score>0?'#fef3c7':'#fee2e2')"
            [style.color]="a.score>=a.maxPoints?'#065f46':(a.score>0?'#92400e':'#991b1b')">
            {{a.score}} / {{a.maxPoints}} pts
          </span>
        </div>
        <p style="font-weight:600;color:var(--text);margin:0 0 8px;font-size:0.9rem;white-space:pre-wrap">{{a.questionText}}</p>
        <div style="background:var(--bg);border-radius:8px;padding:8px 12px;font-size:0.85rem;margin-bottom:6px">
          <strong>Ta réponse :</strong> {{a.studentAnswer || '(aucune réponse)'}}
        </div>
        <div *ngIf="a.type!=='OPEN' && a.correct===false" style="background:#eff6ff;color:#1e40af;padding:8px 12px;border-radius:8px;font-size:0.85rem;margin-bottom:6px">
          <strong>Réponse attendue :</strong> {{a.correctAnswer}}
        </div>
        <div *ngIf="a.type==='OPEN' && a.feedback" style="background:#eff6ff;color:#1e40af;padding:8px 12px;border-radius:8px;font-size:0.85rem;border-left:3px solid var(--primary)">
          💡 {{a.feedback}}
        </div>
        <div *ngIf="a.type==='OPEN' && a.correctAnswer" style="background:var(--bg);padding:8px 12px;border-radius:8px;font-size:0.8rem;margin-top:6px;color:var(--muted)">
          <strong>Corrigé / éléments attendus :</strong> {{a.correctAnswer}}
        </div>
      </div>
    </ng-container>
  </div>

  <!-- ===== COPIES (prof/admin) ===== -->
  <div *ngIf="view==='submissions' && selDevoir">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:0.875rem;flex-wrap:wrap">
      <button (click)="backToList()" style="background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;gap:4px"><i class="bi bi-arrow-left"></i> Devoirs</button>
      <span style="color:var(--border)">›</span>
      <span style="font-weight:700;color:var(--text)">{{selDevoir.title}}</span>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px">
      <h2 style="font-size:1rem;font-weight:700;margin:0">👥 Copies ({{submissions.length}})</h2>
      <div style="display:flex;gap:6px">
        <label class="btn-sm" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;margin:0">
          <i class="bi bi-upload"></i> Importer des copies (CSV)
          <input type="file" accept=".csv" style="display:none" (change)="onImportCsv($event)">
        </label>
        <button class="btn-sm" (click)="downloadTemplate()"><i class="bi bi-download me-1"></i>Modèle CSV</button>
      </div>
    </div>
    <p style="font-size:0.7rem;color:var(--muted);margin:-2px 0 14px">
      Le fichier CSV doit contenir une colonne <code>email</code> et une colonne par question (<code>Q1</code>, <code>Q2</code>…) avec la réponse tapée par chaque élève.
    </p>

    <div *ngIf="importResult" class="notif" [style.background]="importResult.failed?'#fef3c7':'#d1fae5'" [style.color]="importResult.failed?'#92400e':'#065f46'" style="flex-direction:column;align-items:flex-start">
      <div>✅ {{importResult.imported}} copie(s) corrigée(s) automatiquement{{importResult.failed ? ', ⚠️ ' + importResult.failed + ' erreur(s)' : ''}}</div>
      <ul *ngIf="importResult.errors?.length" style="margin:6px 0 0;padding-left:18px;font-size:0.78rem">
        <li *ngFor="let err of importResult.errors">{{err}}</li>
      </ul>
    </div>

    <div *ngIf="!submissions.length" class="empty-state edu-card" style="padding:32px"><i class="bi bi-inbox"></i><h5>Aucune copie</h5><p>Aucun élève n'a encore soumis ce devoir.</p></div>
    <div *ngIf="submissions.length" class="edu-card">
      <div *ngFor="let s of submissions" class="row-item" style="cursor:pointer" (click)="openSubmissionDetail(s)">
        <div style="width:34px;height:34px;border-radius:50%;background:var(--primary);color:white;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.8rem;flex-shrink:0">{{initials(s.studentName)}}</div>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:0.875rem;color:var(--text)">{{s.studentName}}</div>
          <div style="font-size:0.72rem;color:var(--muted)">{{s.studentEmail}} · Soumis le {{s.submittedAt | date:'dd/MM/yyyy à HH:mm'}}</div>
        </div>
        <span *ngIf="s.corrected" style="padding:3px 9px;border-radius:20px;font-size:0.68rem;font-weight:700;background:#d1fae5;color:#065f46">✓ Corrigée</span>
        <span style="padding:3px 9px;border-radius:20px;font-size:0.75rem;font-weight:700;background:var(--bg);border:1px solid var(--border)">{{s.totalScore}} / {{s.maxScore}}</span>
        <i class="bi bi-chevron-right" style="color:var(--muted)"></i>
      </div>
    </div>
  </div>

  <!-- ===== DÉTAIL D'UNE COPIE (prof/admin) ===== -->
  <div *ngIf="view==='submission-detail' && submissionDetail">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:0.875rem;flex-wrap:wrap">
      <button (click)="view='submissions'" style="background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;gap:4px"><i class="bi bi-arrow-left"></i> Copies</button>
      <span style="color:var(--border)">›</span>
      <span style="font-weight:700;color:var(--text)">{{selSubmission?.studentName}}</span>
    </div>

    <div class="edu-card" style="padding:20px;margin-bottom:14px;text-align:center">
      <div style="font-size:2rem;font-weight:800;color:var(--primary)">{{submissionDetail.totalScore}} / {{submissionDetail.maxScore}}</div>
      <div style="font-size:0.8rem;color:var(--muted)">Soumis le {{submissionDetail.submittedAt | date:'dd/MM/yyyy à HH:mm'}}</div>
      <div *ngIf="submissionDetail.corrected" style="margin-top:8px">
        <span style="padding:3px 9px;border-radius:20px;font-size:0.72rem;font-weight:700;background:#d1fae5;color:#065f46">✓ Corrigée par le professeur</span>
      </div>
    </div>

    <ng-container *ngFor="let a of submissionDetail.answers; let i=index">
      <div class="edu-card q-card">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
          <span style="background:linear-gradient(135deg,var(--primary),var(--secondary));color:white;padding:2px 9px;border-radius:20px;font-size:0.68rem;font-weight:700">Q{{i+1}}</span>
          <span style="background:var(--bg);border:1px solid var(--border);padding:2px 8px;border-radius:20px;font-size:0.68rem;color:var(--muted)">{{typeLabel(a.type)}}</span>
          <span style="padding:2px 8px;border-radius:20px;font-size:0.68rem;font-weight:700"
            [style.background]="a.score>=a.maxPoints?'#d1fae5':(a.score>0?'#fef3c7':'#fee2e2')"
            [style.color]="a.score>=a.maxPoints?'#065f46':(a.score>0?'#92400e':'#991b1b')">
            {{a.score}} / {{a.maxPoints}} pts
          </span>
        </div>
        <p style="font-weight:600;color:var(--text);margin:0 0 8px;font-size:0.9rem;white-space:pre-wrap">{{a.questionText}}</p>
        <div style="background:var(--bg);border-radius:8px;padding:8px 12px;font-size:0.85rem;margin-bottom:6px">
          <strong>Réponse de l'élève :</strong> {{a.studentAnswer || '(aucune réponse)'}}
        </div>
        <div *ngIf="a.correctAnswer" style="background:var(--bg);padding:8px 12px;border-radius:8px;font-size:0.8rem;margin-bottom:6px;color:var(--muted)">
          <strong>Corrigé :</strong> {{a.correctAnswer}}
        </div>
        <div *ngIf="a.type==='OPEN' && a.feedback" style="background:#eff6ff;color:#1e40af;padding:8px 12px;border-radius:8px;font-size:0.85rem;border-left:3px solid var(--primary)">
          💡 {{a.feedback}}
        </div>

        <!-- Correction manuelle du professeur -->
        <div style="border-top:1px solid var(--border);margin-top:10px;padding-top:10px" *ngIf="correctionDraft[a.answerId]">
          <label class="lbl" style="margin-bottom:8px">✏️ Correction du professeur</label>
          <div class="fl2">
            <div>
              <label class="lbl" style="font-size:0.72rem;font-weight:500;margin-bottom:4px">Points (max {{a.maxPoints}})</label>
              <input class="inp" type="number" [(ngModel)]="correctionDraft[a.answerId].score" min="0" [max]="a.maxPoints" step="0.5">
            </div>
          </div>
          <div style="margin-top:8px">
            <label class="lbl" style="font-size:0.72rem;font-weight:500;margin-bottom:4px">Commentaire pour l'élève</label>
            <textarea class="inp" rows="2" [(ngModel)]="correctionDraft[a.answerId].feedback" placeholder="Commentaire (optionnel)"></textarea>
          </div>
        </div>
      </div>
    </ng-container>

    <div *ngIf="formError" style="color:#ef4444;font-size:0.85rem;padding:8px 12px;background:#fee2e2;border-radius:8px;margin-bottom:12px">{{formError}}</div>

    <button class="btn-primary" (click)="saveCorrection()" [disabled]="saving">
      {{saving ? 'Enregistrement…' : '💾 Enregistrer la correction'}}
    </button>
  </div>

</div>

<!-- ===== MODAL CRÉATION / ÉDITION ===== -->
<div class="admin-modal" *ngIf="modalOpen" (click)="onModalBg($event)">
  <div class="admin-modal-box" (click)="$event.stopPropagation()">
    <div class="modal-head">
      <h3 style="margin:0;font-size:1rem;font-weight:700">{{modalTitle}}</h3>
      <button (click)="modalOpen=false" style="background:none;border:none;cursor:pointer;font-size:1.5rem;color:var(--muted);line-height:1;padding:0">×</button>
    </div>

    <div class="modal-body">
      <div class="fl">
        <div>
          <label class="lbl">Titre du devoir *</label>
          <input class="inp" [(ngModel)]="df.title" placeholder="Ex : Devoir sur les fractions">
        </div>
        <div>
          <label class="lbl">Description</label>
          <textarea class="inp" [(ngModel)]="df.description" rows="2" placeholder="Consignes pour les élèves…"></textarea>
        </div>
        <div class="fl2">
          <div>
            <label class="lbl">Niveau *</label>
            <select class="inp" [(ngModel)]="df.level" (ngModelChange)="onLevelChange()">
              <option value="">— Choisir —</option>
              <option *ngFor="let l of levelsList" [value]="l.value">{{l.displayName}}</option>
            </select>
          </div>
          <div>
            <label class="lbl">Matière *</label>
            <select class="inp" [(ngModel)]="df.subject" [disabled]="!df.level">
              <option value="">— Choisir —</option>
              <option *ngFor="let s of subjectsForLevel" [value]="s">{{s}}</option>
            </select>
          </div>
        </div>
        <div class="fl2">
          <div>
            <label class="lbl">Date limite (optionnel)</label>
            <input class="inp" type="datetime-local" [(ngModel)]="df.dueDate">
          </div>
          <div>
            <label class="lbl">Durée (minutes)</label>
            <input class="inp" type="number" [(ngModel)]="df.durationMinutes" min="5" max="300">
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--bg);border-radius:8px;cursor:pointer">
          <input type="checkbox" [(ngModel)]="df.published" style="width:16px;height:16px">
          <span style="font-size:0.875rem;font-weight:600;color:var(--text)">Publier (visible par les élèves du niveau choisi)</span>
        </label>
        <label style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--bg);border-radius:8px;cursor:pointer">
          <input type="checkbox" [(ngModel)]="df.exam" style="width:16px;height:16px">
          <span style="font-size:0.875rem;font-weight:600;color:var(--text)">🎓 Marquer comme examen (apparaît dans l'onglet "Examens")</span>
        </label>

        <!-- ====== QUESTIONS ====== -->
        <div style="border-top:1px solid var(--border);padding-top:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <label class="lbl" style="margin:0">❓ Questions ({{df.questions.length}}/{{maxQuestions}})</label>
            <button type="button" class="btn-sm" (click)="addQuestion()" [disabled]="df.questions.length>=maxQuestions"><i class="bi bi-plus-lg me-1"></i>Ajouter une question</button>
          </div>

          <div *ngFor="let q of df.questions; let qi=index" style="border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:10px;background:var(--bg)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <span style="font-size:0.78rem;font-weight:700;color:var(--muted)">Question {{qi+1}}</span>
              <button type="button" class="btn-danger-sm" (click)="removeQuestion(qi)"><i class="bi bi-trash"></i></button>
            </div>

            <select class="inp" [(ngModel)]="q.type" (ngModelChange)="changeQuestionType(q)" style="margin-bottom:8px;font-size:0.82rem">
              <option value="QCM">📋 QCM</option>
              <option value="TRUE_FALSE">✔️ Vrai / Faux</option>
              <option value="SHORT_ANSWER">✏️ Réponse courte</option>
              <option value="FILL_BLANK">🔤 Texte à trous</option>
              <option value="OPEN">📝 Question ouverte (notée par IA)</option>
            </select>

            <textarea class="inp" [(ngModel)]="q.questionText" rows="2" style="font-size:0.82rem;margin-bottom:8px" placeholder="Énoncé de la question *"></textarea>

            <!-- QCM -->
            <div *ngIf="q.type==='QCM'" style="margin-bottom:8px">
              <div *ngFor="let opt of q.options; let oi=index" style="display:flex;gap:6px;margin-bottom:6px;align-items:center">
                <input class="inp" [(ngModel)]="q.options[oi]" [placeholder]="'Option '+'ABCD'[oi]" style="flex:1;font-size:0.8rem;padding:7px 10px">
                <button type="button" (click)="q.correctAnswer=q.options[oi]" title="Bonne réponse"
                  style="padding:5px 9px;border-radius:8px;cursor:pointer;font-size:0.85rem;border:1px solid"
                  [style.background]="q.correctAnswer===opt&&opt?'#d1fae5':'var(--card)'"
                  [style.border-color]="q.correctAnswer===opt&&opt?'#6ee7b7':'var(--border)'"
                  [style.color]="q.correctAnswer===opt&&opt?'#065f46':'var(--muted)'">✅</button>
              </div>
              <p *ngIf="!q.correctAnswer" style="font-size:0.72rem;color:#f59e0b;margin:4px 0 0">⚠️ Aucune bonne réponse sélectionnée</p>
            </div>

            <!-- Vrai / Faux -->
            <div *ngIf="q.type==='TRUE_FALSE'" style="display:flex;gap:8px;margin-bottom:8px">
              <button type="button" class="opt-btn"
                [style.border-color]="q.correctAnswer==='Vrai'?'#6ee7b7':'var(--border)'"
                [style.background]="q.correctAnswer==='Vrai'?'#d1fae5':'var(--card)'"
                [style.color]="q.correctAnswer==='Vrai'?'#065f46':'var(--text)'"
                (click)="q.correctAnswer='Vrai';q.options=['Vrai','Faux']">✅ Vrai</button>
              <button type="button" class="opt-btn"
                [style.border-color]="q.correctAnswer==='Faux'?'#fca5a5':'var(--border)'"
                [style.background]="q.correctAnswer==='Faux'?'#fee2e2':'var(--card)'"
                [style.color]="q.correctAnswer==='Faux'?'#991b1b':'var(--text)'"
                (click)="q.correctAnswer='Faux';q.options=['Vrai','Faux']">❌ Faux</button>
            </div>

            <!-- Réponse courte / Texte à trous -->
            <div *ngIf="q.type==='SHORT_ANSWER' || q.type==='FILL_BLANK'" style="margin-bottom:8px">
              <input class="inp" [(ngModel)]="q.correctAnswer" style="font-size:0.8rem;padding:7px 10px"
                [placeholder]="q.type==='FILL_BLANK'?'Réponse correcte (ex: photosynthèse)':'Réponse correcte (ex: 42)'">
              <p style="font-size:0.7rem;color:var(--muted);margin:4px 0 0" *ngIf="q.type==='FILL_BLANK'">Utilise ___ dans l'énoncé pour marquer les blancs</p>
              <p style="font-size:0.7rem;color:var(--muted);margin:4px 0 0" *ngIf="q.type==='SHORT_ANSWER'">Comparaison insensible à la casse et aux accents</p>
            </div>

            <!-- Question ouverte -->
            <div *ngIf="q.type==='OPEN'" style="margin-bottom:8px">
              <textarea class="inp" [(ngModel)]="q.correctAnswer" rows="2" style="font-size:0.8rem" placeholder="Corrigé / éléments de réponse attendus (utilisés par l'IA pour noter) *"></textarea>
            </div>

            <input class="inp" type="number" [(ngModel)]="q.points" min="1" max="100" style="max-width:100px;font-size:0.8rem;padding:7px 10px" placeholder="Points">
          </div>
          <p *ngIf="!df.questions.length" style="font-size:0.8rem;color:var(--muted);margin:0">Ajoute au moins une question</p>
        </div>

        <div *ngIf="formError" style="color:#ef4444;font-size:0.8rem;padding:6px 10px;background:#fee2e2;border-radius:6px">{{formError}}</div>
      </div>
    </div>

    <div class="modal-foot">
      <button class="btn-cancel" (click)="modalOpen=false">Annuler</button>
      <button class="btn-primary" (click)="saveModal()" [disabled]="saving">
        {{saving ? 'Sauvegarde…' : saveBtnLabel}}
      </button>
    </div>
  </div>
</div>
  `
})
export class DevoirsComponent implements OnInit {
  view: DevoirView = 'list';
  activeTab: 'devoirs' | 'examens' = 'devoirs';
  user: User | null = null;
  devoirs: Devoir[] = [];
  selDevoir: Devoir | null = null;
  answers: Record<number, string> = {};
  result: SubmissionResult | null = null;
  submissions: SubmissionSummary[] = [];
  submissionDetail: SubmissionResult | null = null;
  selSubmission: SubmissionSummary | null = null;
  correctionDraft: Record<number, { score: number; feedback: string }> = {};
  importResult: BulkImportResult | null = null;

  loading = false; saving = false;
  notif = ''; notifOk = true;
  formError = '';

  modalOpen = false;
  modalTitle = ''; saveBtnLabel = 'Créer';
  editId: number | null = null;
  df: CreateDevoirRequest = this.emptyDF();
  maxQuestions = 30;

  levelsList = SCHOOL_LEVELS;

  constructor(private svc: DevoirService, private auth: AuthService) {}

  ngOnInit() {
    this.auth.user$.subscribe(u => this.user = u);
    this.load();
  }

  get isStudent() { return this.user?.role === 'STUDENT'; }

  get filteredDevoirs(): Devoir[] {
    return this.devoirs.filter(d => this.activeTab === 'examens' ? d.exam : !d.exam);
  }

  get subjectsForLevel(): string[] {
    return this.levelsList.find(l => l.value === this.df.level)?.subjects || [];
  }

  load() {
    this.loading = true;
    this.svc.getDevoirs().subscribe({ next: d => { this.devoirs = d; this.loading = false; }, error: () => this.loading = false });
  }

  backToList() {
    this.view = 'list'; this.selDevoir = null; this.result = null;
    this.submissions = []; this.submissionDetail = null; this.importResult = null;
    this.correctionDraft = {};
    this.load();
  }

  // ===== Élève : répondre =====
  openTake(d: Devoir) {
    this.formError = '';
    this.svc.getDevoir(d.id).subscribe(full => {
      this.selDevoir = full;
      this.answers = {};
      full.questions.forEach(q => this.answers[q.id] = '');
      this.view = 'take';
    });
  }

  submit() {
    if (!this.selDevoir) return;
    this.saving = true; this.formError = '';
    const req = { answers: this.selDevoir.questions.map(q => ({ questionId: q.id, answer: this.answers[q.id] || '' })) };
    this.svc.submitDevoir(this.selDevoir.id, req).subscribe({
      next: res => { this.result = res; this.view = 'result'; this.saving = false; this.showOk('Devoir soumis et corrigé ✅'); },
      error: e => { this.formError = e.error?.message || 'Erreur lors de la soumission'; this.saving = false; }
    });
  }

  openResult(d: Devoir) {
    this.svc.getDevoir(d.id).subscribe(full => {
      this.selDevoir = full;
      this.svc.getResult(d.id).subscribe({
        next: r => { this.result = r; this.view = 'result'; },
        error: () => this.showErr('Impossible de récupérer le résultat')
      });
    });
  }

  // ===== Prof/admin : copies =====
  openSubmissions(d: Devoir) {
    this.importResult = null;
    this.svc.getDevoir(d.id).subscribe(full => {
      this.selDevoir = full;
      this.svc.getSubmissions(d.id).subscribe({
        next: s => { this.submissions = s; this.view = 'submissions'; },
        error: () => this.showErr('Impossible de récupérer les copies')
      });
    });
  }

  openSubmissionDetail(s: SubmissionSummary) {
    if (!this.selDevoir) return;
    this.formError = '';
    this.svc.getSubmissionDetail(this.selDevoir.id, s.submissionId).subscribe({
      next: r => {
        this.submissionDetail = r; this.selSubmission = s; this.view = 'submission-detail';
        this.correctionDraft = {};
        r.answers.forEach(a => this.correctionDraft[a.answerId] = { score: a.score, feedback: a.feedback || '' });
      },
      error: () => this.showErr('Impossible de récupérer la copie')
    });
  }

  saveCorrection() {
    if (!this.selDevoir || !this.submissionDetail) return;
    this.saving = true; this.formError = '';
    const corrections: CorrectionInput[] = this.submissionDetail.answers.map(a => {
      const draft = this.correctionDraft[a.answerId];
      return { answerId: a.answerId, score: draft.score, feedback: draft.feedback };
    });
    this.svc.submitCorrection(this.selDevoir.id, this.submissionDetail.submissionId, { corrections }).subscribe({
      next: res => {
        this.submissionDetail = res;
        res.answers.forEach(a => this.correctionDraft[a.answerId] = { score: a.score, feedback: a.feedback || '' });
        if (this.selSubmission) { this.selSubmission.totalScore = res.totalScore; this.selSubmission.corrected = res.corrected; }
        const idx = this.submissions.findIndex(s => s.submissionId === res.submissionId);
        if (idx !== -1) { this.submissions[idx].totalScore = res.totalScore; this.submissions[idx].corrected = res.corrected; }
        this.saving = false;
        this.showOk('Correction enregistrée ✅');
      },
      error: e => { this.formError = e.error?.message || 'Erreur lors de l\'enregistrement de la correction'; this.saving = false; }
    });
  }

  initials(name: string): string {
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
  }

  // ===== Import CSV des copies =====
  private normKey(k: string): string {
    return k.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s_-]+/g, '');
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

  onImportCsv(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.selDevoir) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = this.parseCsv(String(reader.result || ''));
        if (rows.length < 2) { this.showErr('Fichier CSV vide ou invalide'); input.value = ''; return; }
        const headers = rows[0].map(h => this.normKey(h));
        const emailIdx = headers.indexOf('email');
        if (emailIdx === -1) { this.showErr('La colonne "email" est requise dans le fichier CSV'); input.value = ''; return; }
        const qCols: { idx: number, orderIndex: number }[] = [];
        headers.forEach((h, idx) => {
          const m = h.match(/^q(\d+)$/);
          if (m) qCols.push({ idx, orderIndex: parseInt(m[1], 10) });
        });
        const submissions = [];
        for (let r = 1; r < rows.length; r++) {
          const row = rows[r];
          const studentEmail = (row[emailIdx] || '').trim();
          if (!studentEmail) continue;
          const answers = qCols.map(c => ({ orderIndex: c.orderIndex, answer: (row[c.idx] || '').trim() }));
          submissions.push({ studentEmail, answers });
        }
        if (!submissions.length) { this.showErr('Aucune ligne valide dans le fichier CSV'); input.value = ''; return; }
        this.saving = true;
        this.svc.bulkImport(this.selDevoir!.id, { submissions }).subscribe({
          next: res => {
            this.importResult = res;
            this.saving = false; input.value = '';
            this.showOk(`Import terminé : ${res.imported} copie(s) corrigée(s)`);
            this.svc.getSubmissions(this.selDevoir!.id).subscribe(s => this.submissions = s);
          },
          error: e => { this.showErr(e.error?.message || 'Erreur lors de l\'import'); this.saving = false; input.value = ''; }
        });
      } catch (e) {
        this.showErr('Fichier CSV invalide'); input.value = '';
      }
    };
    reader.readAsText(file);
  }

  downloadTemplate() {
    if (!this.selDevoir) return;
    const questions = [...this.selDevoir.questions].sort((a, b) => a.orderIndex - b.orderIndex);
    const headers = ['email', ...questions.map((_, i) => 'Q' + (i + 1))];
    const example = ['eleve@example.com', ...questions.map(q => (q.type === 'QCM' || q.type === 'TRUE_FALSE') ? (q.options[0] || '') : '')];
    const rows = [headers, example];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `modele_copies_${this.selDevoir.id}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ===== Modal création / édition =====
  openModal(d: Devoir | null) {
    this.editId = d?.id || null; this.formError = ''; this.importResult = null;
    const editing = !!this.editId;
    const isExamTab = this.activeTab === 'examens';
    this.modalTitle = editing ? (isExamTab ? "✏️ Modifier l'examen" : '✏️ Modifier le devoir') : (isExamTab ? '➕ Nouvel examen' : '➕ Nouveau devoir');
    this.saveBtnLabel = editing ? 'Enregistrer' : (isExamTab ? "Créer l'examen" : 'Créer le devoir');
    if (d) {
      this.df = {
        title: d.title, description: d.description, subject: d.subject, level: d.level,
        dueDate: d.dueDate ? d.dueDate.substring(0, 16) : undefined,
        durationMinutes: d.durationMinutes, published: d.published, exam: d.exam,
        questions: d.questions.map(q => ({
          questionText: q.questionText, correctAnswer: q.correctAnswer || '', type: q.type,
          options: [...(q.options || [])], points: q.points, orderIndex: q.orderIndex
        }))
      };
    } else {
      this.df = this.emptyDF();
      this.df.exam = this.activeTab === 'examens';
    }
    this.modalOpen = true;
  }

  onLevelChange() {
    if (this.df.subject && !this.subjectsForLevel.includes(this.df.subject)) this.df.subject = '';
  }

  addQuestion() {
    if (this.df.questions.length >= this.maxQuestions) return;
    this.df.questions.push({ questionText: '', correctAnswer: '', type: 'QCM', options: ['', '', '', ''], points: 10, orderIndex: this.df.questions.length + 1 });
  }
  removeQuestion(i: number) {
    this.df.questions.splice(i, 1);
    this.df.questions.forEach((q, idx) => q.orderIndex = idx + 1);
  }
  changeQuestionType(q: QuestionDraft) {
    if (q.type === 'QCM') { q.options = ['', '', '', '']; q.correctAnswer = ''; }
    else if (q.type === 'TRUE_FALSE') { q.options = ['Vrai', 'Faux']; q.correctAnswer = ''; }
    else { q.options = []; q.correctAnswer = ''; }
  }

  saveModal() {
    this.formError = '';
    if (!this.df.title?.trim()) { this.formError = 'Le titre est requis'; return; }
    if (!this.df.level) { this.formError = 'Le niveau est requis'; return; }
    if (!this.df.subject) { this.formError = 'La matière est requise'; return; }
    if (!this.df.questions.length) { this.formError = 'Ajoute au moins une question'; return; }
    for (const [i, q] of this.df.questions.entries()) {
      if (!q.questionText?.trim()) { this.formError = `Question ${i + 1} : énoncé requis`; return; }
      if (!q.correctAnswer?.trim()) {
        this.formError = q.type === 'OPEN' ? `Question ${i + 1} : corrigé / éléments de réponse requis` : `Question ${i + 1} : bonne réponse requise`;
        return;
      }
      if (q.type === 'QCM' && !q.options.includes(q.correctAnswer)) { this.formError = `Question ${i + 1} : sélectionne la bonne réponse parmi les options`; return; }
    }

    this.saving = true;
    const obs = this.editId ? this.svc.updateDevoir(this.editId, this.df) : this.svc.createDevoir(this.df);
    obs.subscribe({
      next: () => {
        const label = this.df.exam ? 'Examen' : 'Devoir';
        this.showOk(this.editId ? `${label} modifié ✅` : `${label} créé ✅`);
        this.modalOpen = false; this.saving = false;
        this.load();
      },
      error: e => { this.formError = e.error?.message || 'Erreur serveur'; this.saving = false; }
    });
  }

  confirmDelete(d: Devoir) {
    if (!confirm(`Supprimer "${d.title}" ? Cette action est irréversible.`)) return;
    this.svc.deleteDevoir(d.id).subscribe({
      next: () => { this.devoirs = this.devoirs.filter(x => x.id !== d.id); this.showOk('Devoir supprimé'); },
      error: () => this.showErr('Erreur lors de la suppression')
    });
  }

  onModalBg(e: Event) { this.modalOpen = false; }

  typeLabel(t: DevoirQuestionType): string {
    return { QCM: '📋 QCM', TRUE_FALSE: '✔️ Vrai/Faux', SHORT_ANSWER: '✏️ Réponse courte', FILL_BLANK: '🔤 Texte à trous', OPEN: '📝 Question ouverte' }[t] || t;
  }

  showOk(m: string) { this.notif = m; this.notifOk = true; setTimeout(() => this.notif = '', 3500); }
  showErr(m: string) { this.notif = m; this.notifOk = false; setTimeout(() => this.notif = '', 4000); }

  private emptyDF(): CreateDevoirRequest {
    return { title: '', description: '', subject: '', level: '' as any, dueDate: undefined, durationMinutes: 30, published: true, exam: false, questions: [] };
  }
}
