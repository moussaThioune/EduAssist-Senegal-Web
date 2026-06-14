import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { VirtualClassroomService } from '../../core/services/virtual-classroom.service';
import { AuthService } from '../../core/services/auth.service';
import { VirtualClassroom, CreateVirtualClassroomRequest, User, SCHOOL_LEVELS, StudentInfo } from '../../core/models/models';

@Component({
  selector: 'app-virtual-classroom',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    .admin-modal { position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:3000;display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto }
    .admin-modal-box { background:var(--card);border-radius:16px;width:100%;max-width:560px;box-shadow:0 20px 60px rgba(0,0,0,0.3);display:flex;flex-direction:column;max-height:90vh }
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
    .notif { padding:10px 16px;border-radius:8px;font-size:0.85rem;display:flex;align-items:center;gap:8px;margin-bottom:14px }
    .cl-card { padding:18px;height:100%;display:flex;flex-direction:column;gap:8px }
    .jitsi-overlay { position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:4000;display:flex;flex-direction:column;padding:16px }
    .jitsi-head { display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;color:white }
  `],
  template: `
<div class="animate-fade-in">

  <!-- ===== HEADER ===== -->
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;flex-wrap:wrap;gap:10px">
    <div>
      <h1 class="page-title">🏫 Classes virtuelles</h1>
      <p class="page-subtitle" *ngIf="isStudent">Rejoins les sessions de visioconférence organisées par tes professeurs</p>
      <p class="page-subtitle" *ngIf="!isStudent">Crée et anime des sessions de visioconférence avec tes élèves</p>
    </div>
    <button *ngIf="!isStudent" class="btn-primary" (click)="openModal()">
      <i class="bi bi-plus-lg me-1"></i> Créer une classe virtuelle
    </button>
  </div>

  <!-- Notification -->
  <div *ngIf="notif" class="notif" [style.background]="notifOk?'#d1fae5':'#fee2e2'" [style.color]="notifOk?'#065f46':'#991b1b'">
    <i class="bi" [class.bi-check-circle-fill]="notifOk" [class.bi-exclamation-circle-fill]="!notifOk"></i>
    {{ notif }}
  </div>

  <div *ngIf="loading" class="text-center py-4"><div class="edu-spinner mx-auto"></div></div>

  <div *ngIf="!loading && !sessions.length" class="empty-state edu-card" style="padding:40px">
    <i class="bi bi-camera-video"></i>
    <h5>Aucune classe virtuelle</h5>
    <p *ngIf="isStudent">Aucune session n'est programmée pour ton niveau pour le moment.</p>
    <p *ngIf="!isStudent">Crée ta première classe virtuelle !</p>
  </div>

  <div *ngIf="!loading && sessions.length" class="row g-3">
    <div class="col-12 col-md-6 col-lg-4" *ngFor="let s of sessions">
      <div class="edu-card cl-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <span style="background:var(--bg);border:1px solid var(--border);padding:2px 9px;border-radius:20px;font-size:0.72rem;color:var(--muted)">{{s.subject}} · {{s.levelDisplayName}}</span>
          <span style="padding:3px 9px;border-radius:20px;font-size:0.68rem;font-weight:700"
            [style.background]="statusBg(s.status)" [style.color]="statusColor(s.status)">
            {{statusLabel(s.status)}}
          </span>
        </div>
        <h3 style="font-size:0.95rem;font-weight:700;margin:0;color:var(--text)">{{s.title}}</h3>
        <p style="font-size:0.78rem;color:var(--muted);margin:0">👨‍🏫 {{s.teacherName}}</p>
        <p *ngIf="s.scheduledAt" style="font-size:0.72rem;color:var(--muted);margin:0">📅 Programmée le {{s.scheduledAt | date:'dd/MM/yyyy à HH:mm'}}</p>

        <div style="flex:1"></div>

        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button *ngIf="s.status==='LIVE'" class="btn-primary" style="flex:1" (click)="join(s)">
            <i class="bi bi-camera-video-fill me-1"></i> Rejoindre
          </button>
          <span *ngIf="isStudent && s.status==='SCHEDULED'" style="font-size:0.78rem;color:var(--muted)">🕒 La session n'a pas encore commencé</span>

          <ng-container *ngIf="!isStudent">
            <button *ngIf="s.status==='SCHEDULED'" class="btn-sm" (click)="start(s)"><i class="bi bi-play-fill me-1"></i>Démarrer</button>
            <button *ngIf="s.status==='LIVE'" class="btn-sm" (click)="end(s)"><i class="bi bi-stop-fill me-1"></i>Terminer</button>
            <button class="btn-danger-sm" (click)="remove(s)"><i class="bi bi-trash"></i></button>
          </ng-container>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- ===== MODAL CRÉATION ===== -->
<div class="admin-modal" *ngIf="modalOpen" (click)="modalOpen=false">
  <div class="admin-modal-box" (click)="$event.stopPropagation()">
    <div class="modal-head">
      <h3 style="margin:0;font-size:1rem;font-weight:700">➕ Nouvelle classe virtuelle</h3>
      <button (click)="modalOpen=false" style="background:none;border:none;cursor:pointer;font-size:1.5rem;color:var(--muted);line-height:1;padding:0">×</button>
    </div>
    <div class="modal-body">
      <div class="fl">
        <div>
          <label class="lbl">Titre de la session *</label>
          <input class="inp" [(ngModel)]="cf.title" placeholder="Ex : Séance de révision - Les fractions">
        </div>
        <div class="fl2">
          <div>
            <label class="lbl">Niveau *</label>
            <select class="inp" [(ngModel)]="cf.level" (ngModelChange)="onLevelChange()">
              <option value="">— Choisir —</option>
              <option *ngFor="let l of levelsList" [value]="l.value">{{l.displayName}}</option>
            </select>
          </div>
          <div>
            <label class="lbl">Matière *</label>
            <select class="inp" [(ngModel)]="cf.subject" [disabled]="!cf.level">
              <option value="">— Choisir —</option>
              <option *ngFor="let s of subjectsForLevel" [value]="s">{{s}}</option>
            </select>
          </div>
        </div>
        <div>
          <label class="lbl">Date et heure de début <span style="font-weight:400;color:var(--muted)">(optionnel — vide = démarrage immédiat)</span></label>
          <input class="inp" type="datetime-local" [(ngModel)]="cf.scheduledAt">
        </div>

        <div *ngIf="cf.level">
          <label class="lbl">📧 Élèves invités par email</label>
          <div *ngIf="loadingStudents" style="font-size:0.8rem;color:var(--muted)">Chargement…</div>
          <div *ngIf="!loadingStudents && !studentsPreview.length" style="font-size:0.8rem;color:var(--muted)">
            Aucun élève inscrit pour ce niveau pour le moment.
          </div>
          <div *ngIf="!loadingStudents && studentsPreview.length" style="max-height:140px;overflow-y:auto;border:1px solid var(--border);border-radius:10px;padding:8px 12px;background:var(--bg)">
            <p style="margin:0 0 6px;font-size:0.78rem;color:var(--muted)">{{studentsPreview.length}} élève(s) recevront le lien de la session par email :</p>
            <div *ngFor="let s of studentsPreview" style="font-size:0.78rem;color:var(--text);padding:2px 0">
              👤 {{s.fullName}} — <span style="color:var(--muted)">{{s.email}}</span>
            </div>
          </div>
        </div>

        <div *ngIf="formError" style="color:#ef4444;font-size:0.8rem;padding:6px 10px;background:#fee2e2;border-radius:6px">{{formError}}</div>
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn-cancel" (click)="modalOpen=false">Annuler</button>
      <button class="btn-primary" (click)="create()" [disabled]="saving">{{saving ? 'Création…' : 'Créer'}}</button>
    </div>
  </div>
</div>

<!-- ===== JITSI OVERLAY ===== -->
<div class="jitsi-overlay" *ngIf="joinUrl">
  <div class="jitsi-head">
    <strong>{{joiningTitle}}</strong>
    <button class="btn-cancel" (click)="leave()"><i class="bi bi-x-lg me-1"></i> Quitter</button>
  </div>
  <iframe [src]="joinUrl" style="flex:1;width:100%;border:0;border-radius:8px" allow="camera; microphone; fullscreen; display-capture"></iframe>
</div>
  `
})
export class VirtualClassroomComponent implements OnInit {
  user: User | null = null;
  sessions: VirtualClassroom[] = [];
  loading = false; saving = false;
  notif = ''; notifOk = true;
  formError = '';

  modalOpen = false;
  cf: CreateVirtualClassroomRequest & { scheduledAt?: string } = this.emptyCF();
  studentsPreview: StudentInfo[] = [];
  loadingStudents = false;

  joinUrl: SafeResourceUrl | null = null;
  joiningTitle = '';

  levelsList = SCHOOL_LEVELS;

  constructor(private svc: VirtualClassroomService, private auth: AuthService, private sanitizer: DomSanitizer) {}

  ngOnInit() {
    this.auth.user$.subscribe(u => this.user = u);
    this.load();
  }

  get isStudent() { return this.user?.role === 'STUDENT'; }

  get subjectsForLevel(): string[] {
    return this.levelsList.find(l => l.value === this.cf.level)?.subjects || [];
  }

  load() {
    this.loading = true;
    this.svc.getSessions().subscribe({ next: s => { this.sessions = s; this.loading = false; }, error: () => this.loading = false });
  }

  openModal() {
    this.cf = this.emptyCF();
    this.studentsPreview = [];
    this.formError = '';
    this.modalOpen = true;
  }

  onLevelChange() {
    this.cf.subject = '';
    this.studentsPreview = [];
    if (!this.cf.level) return;
    this.loadingStudents = true;
    this.svc.getStudentsForLevel(this.cf.level).subscribe({
      next: s => { this.studentsPreview = s; this.loadingStudents = false; },
      error: () => this.loadingStudents = false
    });
  }

  create() {
    if (!this.cf.title?.trim()) { this.formError = 'Le titre est requis'; return; }
    if (!this.cf.level) { this.formError = 'Le niveau est requis'; return; }
    if (!this.cf.subject) { this.formError = 'La matière est requise'; return; }
    this.saving = true;
    const req: CreateVirtualClassroomRequest = {
      title: this.cf.title, subject: this.cf.subject, level: this.cf.level,
      scheduledAt: this.cf.scheduledAt || undefined
    };
    this.svc.createSession(req).subscribe({
      next: s => {
        this.sessions = [s, ...this.sessions];
        const n = this.studentsPreview.length;
        this.showOk(`Classe virtuelle créée ✅ — invitation envoyée par email à ${n} élève(s)`);
        this.modalOpen = false; this.saving = false;
      },
      error: e => { this.formError = e.error?.message || 'Erreur serveur'; this.saving = false; }
    });
  }

  start(s: VirtualClassroom) {
    this.svc.startSession(s.id).subscribe({
      next: updated => { this.sessions = this.sessions.map(x => x.id===updated.id?updated:x); this.showOk('Session démarrée ✅'); },
      error: () => this.showErr('Erreur lors du démarrage')
    });
  }

  end(s: VirtualClassroom) {
    this.svc.endSession(s.id).subscribe({
      next: updated => { this.sessions = this.sessions.map(x => x.id===updated.id?updated:x); this.showOk('Session terminée'); },
      error: () => this.showErr('Erreur')
    });
  }

  remove(s: VirtualClassroom) {
    if (!confirm(`Supprimer "${s.title}" ? Cette action est irréversible.`)) return;
    this.svc.deleteSession(s.id).subscribe({
      next: () => { this.sessions = this.sessions.filter(x => x.id!==s.id); this.showOk('Classe virtuelle supprimée'); },
      error: () => this.showErr('Erreur lors de la suppression')
    });
  }

  join(s: VirtualClassroom) {
    this.joiningTitle = s.title;
    this.joinUrl = this.sanitizer.bypassSecurityTrustResourceUrl(s.jitsiUrl);
  }

  leave() { this.joinUrl = null; this.joiningTitle = ''; }

  statusLabel(st: string): string { return {SCHEDULED:'🕒 Programmée', LIVE:'🟢 En direct', ENDED:'⚪ Terminée'}[st] || st; }
  statusBg(st: string): string { return {SCHEDULED:'#fef3c7', LIVE:'#d1fae5', ENDED:'#f3f4f6'}[st] || '#f3f4f6'; }
  statusColor(st: string): string { return {SCHEDULED:'#92400e', LIVE:'#065f46', ENDED:'#6b7280'}[st] || '#6b7280'; }

  showOk(m: string) { this.notif = m; this.notifOk = true; setTimeout(() => this.notif = '', 3500); }
  showErr(m: string) { this.notif = m; this.notifOk = false; setTimeout(() => this.notif = '', 4000); }

  private emptyCF(): CreateVirtualClassroomRequest & { scheduledAt?: string } {
    return { title:'', subject:'', level:'' as any, scheduledAt:'' };
  }
}
