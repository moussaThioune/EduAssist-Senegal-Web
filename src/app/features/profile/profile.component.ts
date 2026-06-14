import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { User, LevelInfo, StudentStats, SchoolLevel } from '../../core/models/models';

@Component({
  selector: 'app-profile', standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
<div class="fade-up">
  <div class="d-flex align-items-start justify-content-between mb-4 flex-wrap gap-2">
    <div>
      <h2 class="fw-800 mb-1" style="font-size:1.4rem;color:var(--text)">👤 Mon profil</h2>
      <p class="text-sm mb-0" style="color:var(--muted)">Paramètres et préférences de ton compte</p>
    </div>
  </div>

  <div class="row g-4">
    <!-- Carte identité -->
    <div class="col-lg-4">
      <div class="card p-4 text-center mb-3">
        <div class="mx-auto mb-3" style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,#4f46e5,#7c3aed);display:flex;align-items:center;justify-content:center;font-size:1.75rem;font-weight:800;color:#fff">{{initials}}</div>
        <h4 class="fw-700 mb-1">{{user?.firstName}} {{user?.lastName}}</h4>
        <p class="text-sm mb-2" style="color:var(--muted)">{{user?.email}}</p>
        <span *ngIf="isStudent" class="badge bg-primary-soft fw-700 px-3 py-2">{{user?.levelDisplayName}} · {{user?.cycle}}</span>
        <span *ngIf="isTeacher" class="badge bg-primary-soft fw-700 px-3 py-2">👨‍🏫 {{user?.subject}}</span>
        <div *ngIf="user?.examYear" class="mt-2">
          <span class="badge badge-pill badge-bfem" *ngIf="user?.exam==='BFEM'">🏆 Année BFEM</span>
          <span class="badge badge-pill badge-bac" *ngIf="user?.exam==='Baccalauréat'">🏆 Année Bac</span>
        </div>
        <div class="d-flex justify-content-around mt-3 pt-3" style="border-top:1px solid var(--border)">
          <div class="text-center"><div class="fw-800" style="font-size:1.4rem;color:var(--primary)">{{stats?.totalPoints||0}}</div><div class="text-xs" style="color:var(--muted)">Points</div></div>
          <div class="text-center"><div class="fw-800" style="font-size:1.4rem;color:#059669">{{stats?.totalCoursesCompleted||0}}</div><div class="text-xs" style="color:var(--muted)">Terminés</div></div>
          <div class="text-center"><div class="fw-800" style="font-size:1.4rem;color:var(--warning)">{{stats?.totalLessonsCompleted||0}}</div><div class="text-xs" style="color:var(--muted)">Leçons</div></div>
        </div>
      </div>
      <!-- Expiration -->
      <div *ngIf="user?.accountExpiresAt" class="card p-3 mb-3">
        <div class="text-xs fw-700 text-uppercase mb-2" style="color:var(--muted);letter-spacing:.06em">📅 Expiration du compte</div>
        <div class="fw-700 text-sm">{{formatDate(user?.accountExpiresAt)}}</div>
        <div class="text-xs mt-1" style="color:var(--muted)">{{user?.daysUntilExpiry}} jours restants</div>
        <div class="prog-bar mt-2"><div class="prog-fill" [style.width.%]="expiryPct"></div></div>
      </div>
      <!-- Matières (élève) -->
      <div *ngIf="isStudent" class="card p-3">
        <div class="text-xs fw-700 text-uppercase mb-2" style="color:var(--muted);letter-spacing:.06em">📚 Mes matières</div>
        <div class="d-flex flex-wrap gap-1">
          <span *ngFor="let s of (user?.subjects||[])" class="badge bg-primary-soft text-xs">{{s}}</span>
        </div>
      </div>
      <!-- Contact (professeur) -->
      <div *ngIf="isTeacher" class="card p-3">
        <div class="text-xs fw-700 text-uppercase mb-2" style="color:var(--muted);letter-spacing:.06em">📞 Contact</div>
        <div class="text-sm">{{user?.phone}}</div>
      </div>
    </div>

    <!-- Formulaire -->
    <div class="col-lg-8">
      <div *ngIf="saved" class="alert alert-success d-flex align-items-center gap-2 py-2 mb-3">
        <i class="bi bi-check-circle-fill"></i> Profil mis à jour avec succès !
      </div>
      <div *ngIf="error" class="auth-error mb-3">{{error}}</div>

      <div class="card mb-3">
        <div class="card-header"><span class="ch-title"><i class="bi bi-person-fill"></i> Informations personnelles</span></div>
        <div class="p-4">
          <div class="row g-3 mb-3">
            <div class="col-6">
              <label class="d-block text-sm fw-600 mb-1">Prénom</label>
              <input class="form-control" [(ngModel)]="editFirstName">
            </div>
            <div class="col-6">
              <label class="d-block text-sm fw-600 mb-1">Nom</label>
              <input class="form-control" [(ngModel)]="editLastName">
            </div>
          </div>
          <div class="mb-3">
            <label class="d-block text-sm fw-600 mb-1">Email</label>
            <input class="form-control" [value]="user?.email" disabled>
          </div>
          <div *ngIf="isStudent" class="mb-3">
            <label class="d-block text-sm fw-600 mb-1">WhatsApp <span style="color:var(--muted);font-weight:400">(optionnel)</span></label>
            <input class="form-control" [(ngModel)]="editWhatsapp" placeholder="+221771234567">
            <div class="text-xs mt-1" style="color:var(--muted)">Pour recevoir tes rappels de révision 📱</div>
          </div>
          <div *ngIf="isTeacher" class="mb-3">
            <label class="d-block text-sm fw-600 mb-1">Téléphone</label>
            <input class="form-control" [(ngModel)]="editPhone" placeholder="+221771234567">
          </div>
        </div>
      </div>

      <div *ngIf="isStudent" class="card mb-3">
        <div class="card-header"><span class="ch-title"><i class="bi bi-building"></i> École</span></div>
        <div class="p-4">
          <label class="d-block text-sm fw-600 mb-1">Établissement</label>
          <input class="form-control" [(ngModel)]="editSchool" placeholder="Lycée Blaise Diagne">
        </div>
      </div>

      <div *ngIf="isStudent" class="card mb-3">
        <div class="card-header"><span class="ch-title"><i class="bi bi-mortarboard-fill"></i> Niveau scolaire</span></div>
        <div class="p-4">
          <p class="text-sm mb-3" style="color:var(--muted)">Changer de niveau adaptera les cours et l'assistant IA.</p>
          <div class="row g-2">
            <div class="col-6 col-md-4 col-lg-3" *ngFor="let l of levels">
              <div class="text-center p-2 rounded-3 cursor-pointer" style="border:1.5px solid;cursor:pointer;transition:all .2s"
                   [style.border-color]="editLevel===l.value?'var(--primary)':'var(--border)'"
                   [style.background]="editLevel===l.value?'rgba(79,70,229,.07)':'transparent'"
                   (click)="editLevel=l.value">
                <div class="fw-700 text-sm" [style.color]="editLevel===l.value?'var(--primary)':'var(--text)'">{{l.displayName}}</div>
                <div class="text-xs" style="color:var(--muted)">{{l.cycle}}</div>
                <div *ngIf="l.examYear" class="text-xs fw-700 mt-1" style="color:#f59e0b">🏆 {{l.exam}}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div *ngIf="isTeacher" class="card mb-3">
        <div class="card-header"><span class="ch-title"><i class="bi bi-journal-bookmark-fill"></i> Matière enseignée</span></div>
        <div class="p-4">
          <div class="row g-2">
            <div class="col-6 col-md-4 col-lg-3" *ngFor="let s of allSubjects">
              <div class="text-center p-2 rounded-3 cursor-pointer" style="border:1.5px solid;cursor:pointer;transition:all .2s"
                   [style.border-color]="editSubject===s?'var(--primary)':'var(--border)'"
                   [style.background]="editSubject===s?'rgba(79,70,229,.07)':'transparent'"
                   (click)="editSubject=s">
                <div class="fw-700 text-sm" [style.color]="editSubject===s?'var(--primary)':'var(--text)'">{{s}}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button (click)="save()" [disabled]="saving" class="btn btn-primary px-4 py-2 fw-700">
        <span *ngIf="!saving"><i class="bi bi-check-lg me-2"></i>Enregistrer</span>
        <span *ngIf="saving"><span class="spinner-border spinner-border-sm me-2"></span>Sauvegarde…</span>
      </button>

      <div class="card mt-3">
        <div class="card-header" style="background:#fff5f5">
          <span class="ch-title" style="color:var(--danger)"><i class="bi bi-exclamation-triangle-fill"></i> Déconnexion</span>
        </div>
        <div class="p-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <p class="text-sm mb-0" style="color:var(--muted)">Mettre fin à ta session EduAssist</p>
          <button (click)="logout()" class="btn btn-outline-danger btn-sm fw-600">
            <i class="bi bi-box-arrow-right me-1"></i>Se déconnecter
          </button>
        </div>
      </div>
    </div>
  </div>
</div>
`
})
export class ProfileComponent implements OnInit {
  user: User|null=null; stats: StudentStats|null=null; levels: LevelInfo[]=[];
  editFirstName=''; editLastName=''; editLevel: SchoolLevel|''=''; editWhatsapp='';
  editSchool=''; editSubject=''; editPhone='';
  saving=false; saved=false; error='';

  constructor(private auth: AuthService) {}
  ngOnInit() {
    this.auth.user$.subscribe(u=>{this.user=u;if(u){
      this.editFirstName=u.firstName;this.editLastName=u.lastName;this.editLevel=u.level||'';this.editWhatsapp=u.whatsappNumber||'';
      this.editSchool=u.school||'';this.editSubject=u.subject||'';this.editPhone=u.phone||'';
    }});
    this.auth.getStats().subscribe({next:s=>this.stats=s,error:()=>{}});
    this.auth.getLevels().subscribe({next:l=>this.levels=l,error:()=>{}});
  }
  get isStudent(){ return this.user?.role==='STUDENT'; }
  get isTeacher(){ return this.user?.role==='TEACHER'; }
  get allSubjects(){
    const set = new Set<string>();
    this.levels.forEach(l=>l.subjects.forEach(s=>set.add(s)));
    return Array.from(set).sort();
  }
  get initials(){ return this.user?(this.user.firstName[0]+this.user.lastName[0]).toUpperCase():'?'; }
  get expiryPct(){ if(!this.user?.daysUntilExpiry) return 0; return Math.min(100,(this.user.daysUntilExpiry/365)*100); }
  formatDate(d?: string){ return d?new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):''; }
  save(){
    if(!this.editFirstName||!this.editLastName){this.error='Prénom et nom requis';return;}
    this.saving=true;this.error='';this.saved=false;
    const payload: any = {firstName:this.editFirstName,lastName:this.editLastName};
    if(this.isStudent){ payload.level=this.editLevel as SchoolLevel; payload.whatsappNumber=this.editWhatsapp; payload.school=this.editSchool; }
    if(this.isTeacher){ payload.subject=this.editSubject; payload.phone=this.editPhone; }
    this.auth.updateProfile(payload).subscribe({
      next:()=>{this.saved=true;this.saving=false;setTimeout(()=>this.saved=false,3000);},
      error:e=>{this.error=e.error?.message||'Erreur';this.saving=false;}
    });
  }
  logout(){ this.auth.logout(); }
}
