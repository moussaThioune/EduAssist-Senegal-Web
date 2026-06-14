import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ChatService } from '../../core/services/chat.service';
import { AuthService } from '../../core/services/auth.service';
import { ChatMessage, User, ChatMode, RevisionSheetResponse } from '../../core/models/models';
import { marked } from 'marked';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
<div class="fade-up" style="display:flex;flex-direction:column;height:calc(100vh - 130px)">

  <div class="mb-3 d-flex align-items-start justify-content-between flex-wrap gap-2">
    <div>
      <h2 class="fw-800 mb-1" style="font-size:1.4rem;color:var(--text)">🤖 Assistant IA</h2>
      <p class="text-sm mb-0" style="color:var(--muted)">Programme sénégalais · BFEM & Bac · Réponses adaptées à ton niveau</p>
    </div>
  </div>

  <!-- Barre de modes -->
  <div class="chat-mode-bar mb-3">
    <button class="mode-btn" [class.active]="mode==='CHAT'" (click)="setMode('CHAT')">💬 Chat libre</button>
    <button *ngIf="showBfemPrep" class="mode-btn mode-bfem" [class.active]="mode==='BFEM'" (click)="setMode('BFEM')">🎓 Prépa. BFEM</button>
    <button *ngIf="showBacPrep" class="mode-btn mode-bac" [class.active]="mode==='BAC'" (click)="setMode('BAC')">🏆 Prépa. Bac</button>
    <button *ngIf="showRevisionSheet" class="mode-btn mode-sheet" [class.active]="mode==='REVISION_SHEET'" (click)="setMode('REVISION_SHEET')">📄 Fiche révision</button>
    <button class="mode-btn mode-photo" [class.active]="mode==='PHOTO'" (click)="setMode('PHOTO')">📸 Photo exercice</button>
  </div>

  <!-- Badge si année d'examen -->
  <div *ngIf="user?.examYear && (mode==='CHAT'||mode==='BFEM'||mode==='BAC')" class="mb-3">
    <div class="p-2 rounded-3 d-flex align-items-center gap-2" style="background:#fef3c7;border:1px solid #f59e0b">
      <span>🏆</span>
      <span class="text-sm fw-700" style="color:#92400e">Année {{user?.exam}} — Mode préparation optimisé</span>
    </div>
  </div>

  <div style="flex:1;display:flex;gap:1rem;min-height:0">

    <!-- Sidebar sessions (desktop) -->
    <div class="d-none d-xl-flex flex-column gap-2" style="width:200px;flex-shrink:0">
      <button (click)="newSession()" class="btn btn-primary btn-sm fw-600 w-100">
        <i class="bi bi-plus-circle me-1"></i> Nouvelle session
      </button>
      <div class="card" style="flex:1;overflow:hidden;display:flex;flex-direction:column">
        <div class="px-3 py-2" style="border-bottom:1px solid var(--border);font-size:.7rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.08em">
          Historique
        </div>
        <div style="flex:1;overflow-y:auto;padding:.375rem">
          <div *ngIf="!sessions.length" class="text-center p-3 text-sm" style="color:var(--muted)">Aucune session</div>
          <div *ngFor="let s of sessions" (click)="loadSes(s)"
               class="p-2 rounded-2 text-sm"
               style="cursor:pointer;transition:background .15s;border-left:3px solid transparent;margin-bottom:2px"
               [style.background]="curSes===s?'var(--bg)':'transparent'"
               [style.border-left-color]="curSes===s?'var(--primary)':'transparent'">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;color:var(--text)">
              Session {{s.slice(0,10)}}…
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Zone principale -->
    <div style="flex:1;min-width:0;display:flex;flex-direction:column">

      <!-- ── FICHE DE RÉVISION ── -->
      <div *ngIf="mode==='REVISION_SHEET'" class="chat-wrap" style="height:100%">
        <div class="chat-header">
          <div class="d-flex align-items-center gap-3" style="flex:1;flex-wrap:wrap">
            <input [(ngModel)]="sheetTopic" class="form-control form-control-sm" style="max-width:250px"
                   placeholder="Sujet (ex: Les fractions, Pythagore…)">
            <select [(ngModel)]="sheetSubject" class="form-select form-select-sm" style="max-width:180px">
              <option value="">— Matière —</option>
              <option *ngFor="let s of (user?.subjects||[])" [value]="s">{{s}}</option>
            </select>
            <button (click)="generateSheet()" [disabled]="!sheetTopic||sheetLoading" class="btn btn-sm fw-700"
                    style="background:#10b981;color:#fff;border:none;border-radius:8px">
              <span *ngIf="!sheetLoading"><i class="bi bi-lightning me-1"></i>Générer</span>
              <span *ngIf="sheetLoading"><span class="spinner-border spinner-border-sm me-1"></span>Génération…</span>
            </button>
            <button *ngIf="sheet" (click)="printSheet()" class="btn btn-sm btn-outline-secondary">
              <i class="bi bi-printer me-1"></i>Imprimer
            </button>
          </div>
        </div>
        <div style="flex:1;overflow-y:auto;padding:1.5rem">
          <div *ngIf="!sheet && !sheetLoading" class="empty text-center">
            <div style="font-size:3rem;margin-bottom:1rem">📄</div>
            <h5>Génère une fiche de révision</h5>
            <p>Entre un thème et sélectionne la matière</p>
            <div class="d-flex flex-wrap gap-2 justify-content-center mt-3">
              <button *ngFor="let ex of sheetExamples" (click)="sheetTopic=ex.t;sheetSubject=ex.s"
                      class="btn btn-sm btn-outline-secondary">{{ex.t}}</button>
            </div>
          </div>
          <div *ngIf="sheetLoading" class="text-center py-5">
            <div class="spinner mx-auto mb-3"></div>
            <p class="text-sm" style="color:var(--muted)">Génération de ta fiche…</p>
          </div>
          <div *ngIf="sheet && !sheetLoading">
            <div class="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
              <h4 class="fw-800 mb-0">{{sheet.title}} <span class="text-sm fw-400" style="color:var(--muted)">— {{sheet.subject}}</span></h4>
              <span class="badge bg-primary-soft">{{sheet.level}}</span>
            </div>
            <div class="lesson-body" [innerHTML]="renderMd(sheet.content)"></div>
          </div>
        </div>
      </div>

      <!-- ── PHOTO EXERCICE ── -->
      <div *ngIf="mode==='PHOTO'" class="chat-wrap" style="height:100%">
        <div class="chat-header">
          <div class="d-flex align-items-center gap-2 flex-wrap" style="flex:1">
            <span class="fw-700 text-sm">📸 Analyse de photo d'exercice</span>
            <span class="text-sm" style="color:var(--muted)">Prends une photo de ton cahier ou livre</span>
          </div>
        </div>
        <div class="p-3" style="border-bottom:1px solid var(--border)">
          <div class="photo-zone" (dragover)="$event.preventDefault();drag=true" (dragleave)="drag=false"
               (drop)="onDrop($event)" (click)="fileInput.click()" [class.dragover]="drag" *ngIf="!photoPreview">
            <i class="bi bi-camera text-primary" style="font-size:2.5rem;display:block;margin-bottom:.75rem"></i>
            <p class="fw-600 mb-1">Clique ou glisse une photo ici</p>
            <p class="text-sm mb-0" style="color:var(--muted)">JPG, PNG — max 5MB</p>
          </div>
          <input #fileInput type="file" accept="image/*" style="display:none" (change)="onFile($event)">
          <div *ngIf="photoPreview" class="d-flex align-items-start gap-3 flex-wrap">
            <div style="position:relative;display:inline-block">
              <img [src]="photoPreview" style="max-height:200px;border-radius:10px;border:1px solid var(--border)">
              <button (click)="clearPhoto()" style="position:absolute;top:-8px;right:-8px;width:24px;height:24px;border-radius:50%;background:#ef4444;color:#fff;border:none;cursor:pointer;font-size:.9rem;line-height:1">×</button>
            </div>
            <div style="flex:1;min-width:200px">
              <input [(ngModel)]="photoQ" class="form-control form-control-sm mb-2" placeholder="Question sur la photo (optionnel)" (keyup.enter)="sendPhoto()">
              <button (click)="sendPhoto()" [disabled]="!photoPreview||sending" class="btn btn-sm fw-700" style="background:#0ea5e9;color:#fff;border:none;border-radius:8px">
                {{sending?'Analyse en cours…':'🔍 Analyser avec l\'IA'}}
              </button>
            </div>
          </div>
        </div>
        <div class="chat-msgs" #msgBox>
          <ng-container [ngTemplateOutlet]="bubbles"></ng-container>
        </div>
      </div>

      <!-- ── CHAT / BFEM / BAC ── -->
      <div *ngIf="mode==='CHAT'||mode==='BFEM'||mode==='BAC'" class="chat-wrap" style="height:100%">
        <div class="chat-header">
          <div class="cb-avatar" style="background:linear-gradient(135deg,#4f46e5,#7c3aed)">🤖</div>
          <div style="flex:1">
            <div class="fw-700 text-sm">{{modeLabel}}</div>
            <div class="text-xs" style="color:var(--success);display:flex;align-items:center;gap:.375rem">
              <span style="width:6px;height:6px;background:var(--success);border-radius:50%;display:inline-block"></span>
              En ligne · {{user?.levelDisplayName}} · Programme sénégalais
            </div>
          </div>
          <select [(ngModel)]="subject" class="form-select form-select-sm" style="max-width:160px">
            <option value="">Toutes matières</option>
            <option *ngFor="let s of (user?.subjects||[])" [value]="s">{{s}}</option>
          </select>
          <button (click)="newSession()" class="btn btn-sm btn-outline-secondary" title="Nouvelle session">
            <i class="bi bi-plus-lg"></i>
          </button>
        </div>
        <div class="chat-msgs" #msgBox>
          <div *ngIf="!messages.length" class="text-center py-5">
            <div style="font-size:3rem;margin-bottom:1rem">{{modeEmoji}}</div>
            <h5 class="fw-700 mb-2">Bonjour {{user?.firstName}} !</h5>
            <p class="text-sm mb-3" style="color:var(--muted);max-width:380px;margin:0 auto">
              <ng-container *ngIf="mode==='BFEM'">Mode préparation BFEM activé — programme officiel sénégalais</ng-container>
              <ng-container *ngIf="mode==='BAC'">Mode préparation Bac activé — programme officiel sénégalais</ng-container>
              <ng-container *ngIf="mode==='CHAT'">Pose ta question, je suis spécialisé sur le programme sénégalais !</ng-container>
            </p>
            <div class="d-flex flex-wrap gap-2 justify-content-center">
              <button *ngFor="let s of suggestions" (click)="sendText(s)"
                      class="btn btn-sm btn-outline-secondary">{{s}}</button>
            </div>
          </div>
          <ng-container [ngTemplateOutlet]="bubbles"></ng-container>
        </div>
        <div class="chat-input">
          <div class="ci-row">
            <textarea #inputRef [(ngModel)]="inputText" placeholder="Ta question… (Entrée pour envoyer)"
                      (keydown.enter)="$event.preventDefault();send()"
                      (input)="autoResize($event)" rows="1" [disabled]="sending"></textarea>
            <button class="ci-send" (click)="send()" [disabled]="!inputText.trim()||sending">
              <i *ngIf="!sending" class="bi bi-send-fill"></i>
              <span *ngIf="sending" class="spinner-border spinner-border-sm"></span>
            </button>
          </div>
          <div class="ci-hint">Programme INEADE/MENFP Sénégal · Réponses adaptées à {{user?.levelDisplayName}}</div>
        </div>
      </div>

    </div>
  </div>
</div>

<!-- Template bulles -->
<ng-template #bubbles>
  <div *ngFor="let msg of messages" class="chat-bubble" [class.cb-user]="msg.role==='USER'" [class.cb-bot]="msg.role==='ASSISTANT'">
    <div class="cb-avatar"
         [style.background]="msg.role==='USER'?'linear-gradient(135deg,#4f46e5,#7c3aed)':'linear-gradient(135deg,#059669,#10b981)'">
      {{msg.role==='USER'?initials:'🤖'}}
    </div>
    <div>
      <div *ngIf="msg.mode && msg.mode!=='CHAT' && msg.role==='ASSISTANT'" class="mb-1">
        <span class="badge badge-pill text-xs"
              [class.badge-bfem]="msg.mode==='BFEM'" [class.badge-bac]="msg.mode==='BAC'"
              [class.bg-info-soft]="msg.mode==='PHOTO'" [class.bg-success-soft]="msg.mode==='REVISION_SHEET'">
          {{msg.mode==='BFEM'?'🎓 BFEM':msg.mode==='BAC'?'🏆 BAC':msg.mode==='PHOTO'?'📸 Photo':'📄 Fiche'}}
        </span>
      </div>
      <div class="cb-body">
        <div *ngIf="msg.isLoading" class="chat-typing"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>
        <div *ngIf="!msg.isLoading && msg.role==='ASSISTANT'" [innerHTML]="renderMd(msg.content)"></div>
        <span *ngIf="!msg.isLoading && msg.role==='USER'">{{msg.content}}</span>
      </div>
      <div *ngIf="msg.role==='ASSISTANT' && !msg.isLoading" class="chat-actions">
        <button (click)="like(msg)" [class.liked]="msg.liked">
          <i class="bi" [class.bi-hand-thumbs-up-fill]="msg.liked" [class.bi-hand-thumbs-up]="!msg.liked"></i>
          {{msg.liked?'Utile !':'Utile ?'}}
        </button>
        <button (click)="copy(msg.content)"><i class="bi bi-clipboard me-1"></i>Copier</button>
      </div>
    </div>
  </div>
</ng-template>
`
})
export class ChatComponent implements OnInit, AfterViewChecked {
  @ViewChild('msgBox') msgBox!: ElementRef;
  @ViewChild('inputRef') inputRef!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;

  messages: ChatMessage[] = [];
  sessions: string[] = [];
  curSes = '';
  inputText = '';
  sending = false;
  subject = '';
  user: User | null = null;
  mode: ChatMode = 'CHAT';
  drag = false;

  // Fiche
  sheet: RevisionSheetResponse | null = null;
  sheetTopic = ''; sheetSubject = ''; sheetLoading = false;
  sheetExamples = [
    {t:'Les fractions', s:'Mathématiques'},
    {t:'La photosynthèse', s:'Sciences de la Vie et de la Terre'},
    {t:'Empire du Mali', s:'Histoire-Géographie'},
    {t:'Théorème de Pythagore', s:'Mathématiques'},
    {t:'Present Perfect', s:'Anglais'},
  ];

  // Photo
  photoPreview: string|null = null;
  photoBase64 = ''; photoMediaType = ''; photoQ = '';

  private shouldScroll = false;

  constructor(
    private chatSvc: ChatService, private auth: AuthService,
    private route: ActivatedRoute, private san: DomSanitizer
  ) {}

  ngOnInit() {
    this.auth.user$.subscribe(u => {
      this.user = u;
      if (u?.examYear) this.mode = u.exam === 'BFEM' ? 'BFEM' : 'BAC';
      this.sanitizeMode();
    });
    this.chatSvc.messages$.subscribe(m => { this.messages = m; this.shouldScroll = true; });
    this.chatSvc.getSessions().subscribe({ next: s => this.sessions = s, error: () => {} });
    this.route.queryParams.subscribe(p => {
      if (p['mode']) this.mode = p['mode'] as ChatMode;
      if (p['subject']) this.subject = p['subject'];
      this.sanitizeMode();
    });
  }

  ngAfterViewChecked() { if (this.shouldScroll) { this.scroll(); this.shouldScroll = false; } }

  setMode(m: ChatMode) { this.mode = m; if (m !== 'REVISION_SHEET') this.sheet = null; }

  /** Remet le mode sur CHAT si le mode courant n'est pas autorisé pour le niveau de l'élève */
  private sanitizeMode() {
    if (this.mode === 'REVISION_SHEET' && !this.showRevisionSheet) this.mode = 'CHAT';
    if (this.mode === 'BFEM' && !this.showBfemPrep) this.mode = 'CHAT';
    if (this.mode === 'BAC' && !this.showBacPrep) this.mode = 'CHAT';
  }

  /** Fiches de révision désactivées pour le collège (6e, 5e, 4e, 3e) */
  get showRevisionSheet() {
    const collegeLevels: string[] = ['SIXIEME', 'CINQUIEME', 'QUATRIEME', 'TROISIEME'];
    return !this.user?.level || !collegeLevels.includes(this.user.level);
  }

  /** Prépa. BFEM masquée en 6e, 5e et 4e (réservée à la 3e et au lycée) */
  get showBfemPrep() {
    const hiddenLevels: string[] = ['SIXIEME', 'CINQUIEME', 'QUATRIEME'];
    return !this.user?.level || !hiddenLevels.includes(this.user.level);
  }

  /** Prépa. Bac masquée en 6e, 5e et 4e (réservée au lycée) */
  get showBacPrep() {
    const hiddenLevels: string[] = ['SIXIEME', 'CINQUIEME', 'QUATRIEME'];
    return !this.user?.level || !hiddenLevels.includes(this.user.level);
  }

  get modeLabel() {
    if (this.mode === 'BFEM') return '🎓 Préparation BFEM — Sénégal';
    if (this.mode === 'BAC')  return '🏆 Préparation Bac — Sénégal';
    return '🤖 Assistant IA Sénégal';
  }
  get modeEmoji() { return {CHAT:'🤖',BFEM:'🎓',BAC:'🏆',REVISION_SHEET:'📄',PHOTO:'📸'}[this.mode]||'🤖'; }
  get suggestions() {
    if (this.mode==='BFEM') return ['Sujet type Maths BFEM','Méthode dissertation BFEM','Exercice SVT BFEM','Révision Histoire-Géo BFEM'];
    if (this.mode==='BAC')  return ['Méthode dissertation Philo Bac','Exercice Maths Terminale','Commentaire de texte Bac','Physique-Chimie Terminale'];
    return ['Explique-moi les fractions','La photosynthèse c\'est quoi ?','Résous 2x + 5 = 13','Comment rédiger une intro ?'];
  }

  send() {
    const t = this.inputText.trim();
    if (!t || this.sending) return;
    this.inputText = '';
    this.doSend(t);
  }

  sendText(t: string) { this.inputText = t; this.send(); }

  doSend(text: string, imageBase64?: string, imageMediaType?: string) {
    this.sending = true;
    this.chatSvc.push({ role: 'USER', content: text, mode: this.mode });
    this.chatSvc.push({ role: 'ASSISTANT', content: '', isLoading: true, mode: this.mode });
    this.chatSvc.send({ message: text, subject: this.subject||undefined, sessionId: this.curSes||undefined, language: 'FR', mode: this.mode, imageBase64, imageMediaType }).subscribe({
      next: r => {
        const msgs = this.chatSvc.msgs.filter(m => !m.isLoading);
        msgs.push({ role: 'ASSISTANT', content: r.content, id: r.id, mode: this.mode });
        this.chatSvc['msgsSub_'].next(msgs);
        this.curSes = r.sessionId;
        this.sending = false;
        if (!this.sessions.includes(r.sessionId)) this.sessions = [r.sessionId, ...this.sessions];
        setTimeout(() => this.inputRef?.nativeElement?.focus(), 50);
      },
      error: () => {
        const msgs = this.chatSvc.msgs.filter(m => !m.isLoading);
        msgs.push({ role: 'ASSISTANT', content: '😔 Problème technique. Réessaie dans un instant !', mode: this.mode });
        this.chatSvc['msgsSub_'].next(msgs);
        this.sending = false;
      }
    });
  }

  generateSheet() {
    if (!this.sheetTopic || this.sheetLoading) return;
    this.sheetLoading = true; this.sheet = null;
    this.chatSvc.generateRevisionSheet(this.sheetTopic, this.sheetSubject, 'FR').subscribe({
      next: s => { this.sheet = s; this.sheetLoading = false; },
      error: () => this.sheetLoading = false
    });
  }

  printSheet() { window.print(); }

  onFile(e: Event) { const f = (e.target as HTMLInputElement).files?.[0]; if (f) this.loadFile(f); }
  onDrop(e: DragEvent) { e.preventDefault(); this.drag = false; const f = e.dataTransfer?.files?.[0]; if (f?.type.startsWith('image/')) this.loadFile(f); }
  loadFile(f: File) {
    if (f.size > 5*1024*1024) { alert('Image trop grande (max 5MB)'); return; }
    this.photoMediaType = f.type;
    const r = new FileReader();
    r.onload = e => { this.photoPreview = e.target?.result as string; this.photoBase64 = (this.photoPreview as string).split(',')[1]; };
    r.readAsDataURL(f);
  }
  clearPhoto() { this.photoPreview = null; this.photoBase64 = ''; this.photoMediaType = ''; }
  sendPhoto() {
    if (!this.photoBase64 || this.sending) return;
    const t = this.photoQ || 'Analyse cet exercice et explique-moi la solution étape par étape.';
    this.photoQ = '';
    this.doSend(t, this.photoBase64, this.photoMediaType);
    this.clearPhoto();
  }

  newSession() { this.curSes = ''; this.chatSvc.newSession(); }
  loadSes(id: string) { this.curSes = id; this.chatSvc.loadSession(id).subscribe({ error: () => {} }); }

  like(msg: ChatMessage) { if (!msg.id) return; this.chatSvc.toggleLike(msg.id).subscribe({ next: () => msg.liked = !msg.liked, error: () => {} }); }
  copy(t: string) { navigator.clipboard?.writeText(t); }
  renderMd(c: string): SafeHtml { return this.san.bypassSecurityTrustHtml(marked.parse(c||'') as string); }
  autoResize(e: Event) { const t = e.target as HTMLTextAreaElement; t.style.height='auto'; t.style.height=Math.min(t.scrollHeight,120)+'px'; }
  scroll() { try { const c = this.msgBox?.nativeElement; if (c) c.scrollTop = c.scrollHeight; } catch {} }
  get initials() { return this.user ? (this.user.firstName[0]+this.user.lastName[0]).toUpperCase() : '?'; }
}
