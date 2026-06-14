import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/models';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLinkActive],
  template: `
<nav class="sidebar" [class.open]="open">

  <a class="sidebar-brand" routerLink="/dashboard" (click)="close()">
    <div class="brand-icon">🎓</div>
    <div>
      <div class="brand-name">Edu<span>Assist</span></div>
      <div class="brand-tag">SÉNÉGAL 🇸🇳</div>
    </div>
  </a>

  <div class="sidebar-user" *ngIf="user">
    <div class="s-avatar">{{initials}}</div>
    <div style="flex:1;min-width:0">
      <div class="s-name">{{user.firstName}} {{user.lastName}}</div>
      <div class="s-level" *ngIf="user.levelDisplayName">{{user.levelDisplayName}} · {{user.cycle}}</div>
      <div class="s-level" *ngIf="!user.levelDisplayName && user.subject">👨‍🏫 {{user.subject}}</div>
    </div>
    <div class="s-pts">⭐ {{user.totalPoints}}</div>
  </div>

  <div class="sidebar-exam-badge" *ngIf="user?.examYear">
    🏆 Année {{user?.exam}}
  </div>

  <div class="sidebar-nav">
    <div class="nav-label">Général</div>
    <a routerLink="/dashboard" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}" class="nav-item" (click)="close()">
      <i class="bi bi-speedometer2"></i> Tableau de bord
    </a>
    <a routerLink="/courses" routerLinkActive="active" class="nav-item" (click)="close()">
      <i class="bi bi-collection"></i> Mes cours
    </a>
    <a routerLink="/devoirs" routerLinkActive="active" class="nav-item" (click)="close()">
      <i class="bi bi-journal-check"></i> Devoirs
    </a>
    <a *ngIf="user?.role==='TEACHER' || isAdmin" routerLink="/my-courses" routerLinkActive="active" class="nav-item" (click)="close()">
      <i class="bi bi-easel"></i> Gérer mes cours
    </a>
    <a routerLink="/classes" routerLinkActive="active" class="nav-item" (click)="close()">
      <i class="bi bi-camera-video"></i> Classe virtuelle
    </a>

    <div class="nav-label">Outils IA</div>
    <a routerLink="/chat" routerLinkActive="active" class="nav-item" (click)="close()">
      <i class="bi bi-robot"></i> Assistant IA
    </a>
    <a *ngIf="user?.examYear" [routerLink]="['/chat']" [queryParams]="{mode: user?.exam==='BFEM'?'BFEM':'BAC'}" routerLinkActive="active" class="nav-item" (click)="close()">
      <i class="bi bi-trophy"></i> Prépa. {{user?.exam}}
    </a>
    <a *ngIf="showRevisionSheet" [routerLink]="['/chat']" [queryParams]="{mode:'REVISION_SHEET'}" routerLinkActive="active" class="nav-item" (click)="close()">
      <i class="bi bi-file-earmark-text"></i> Fiches révision
    </a>
    <a [routerLink]="['/chat']" [queryParams]="{mode:'PHOTO'}" routerLinkActive="active" class="nav-item" (click)="close()">
      <i class="bi bi-camera"></i> Photo exercice
    </a>

    <div class="nav-label">Matières</div>
    <a *ngFor="let s of (user?.subjects?.slice(0,7)||[])"
       [routerLink]="['/courses']" [queryParams]="{subject:s}" class="nav-item" (click)="close()">
      <i class="bi" [class]="icon(s)"></i>
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{s}}</span>
    </a>

    <div class="nav-label">Compte</div>
    <a routerLink="/profile" routerLinkActive="active" class="nav-item" (click)="close()">
      <i class="bi bi-person-circle"></i> Mon profil
    </a>
    <a *ngIf="isAdmin" routerLink="/admin" routerLinkActive="active" class="nav-item" (click)="close()" style="color:rgba(251,191,36,.8)">
      <i class="bi bi-shield-check"></i> Administration
    </a>
  </div>

  <div class="sidebar-footer">
    <button (click)="logout()" class="nav-item" style="background:none;border:none;cursor:pointer;width:100%;text-align:left;color:rgba(199,210,254,.5);font-size:.875rem;padding:.5rem 0;display:flex;align-items:center;gap:.75rem;font-family:inherit">
      <i class="bi bi-box-arrow-left" style="width:18px;text-align:center"></i> Déconnexion
    </button>
  </div>
</nav>
`
})
export class SidebarComponent implements OnInit {
  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  user: User | null = null;

  constructor(private auth: AuthService) {}
  ngOnInit() { this.auth.user$.subscribe(u => this.user = u); }

  get initials() { return this.user ? (this.user.firstName[0]+this.user.lastName[0]).toUpperCase() : '?'; }
  get isAdmin()   { return this.user?.role === 'ADMIN'; }

  /** Fiches de révision désactivées pour le collège (6e, 5e, 4e, 3e) */
  get showRevisionSheet() {
    const collegeLevels: string[] = ['SIXIEME', 'CINQUIEME', 'QUATRIEME', 'TROISIEME'];
    return !this.user?.level || !collegeLevels.includes(this.user.level);
  }
  close()   { this.closed.emit(); }
  logout()  { this.auth.logout(); }

  icon(s: string): string {
    const m: Record<string,string> = {
      'Mathématiques':'bi-calculator-fill','Français':'bi-book-fill',
      'Histoire-Géographie':'bi-globe2','Sciences de la Vie et de la Terre':'bi-tree-fill',
      'Physique-Chimie':'bi-flask-fill','Anglais':'bi-translate',
      'Philosophie':'bi-lightbulb-fill','Arabe':'bi-journal-text',
      'Éducation Civique':'bi-bank','EPS':'bi-activity','Informatique':'bi-cpu-fill'
    };
    return m[s] || 'bi-journal-text';
  }
}
