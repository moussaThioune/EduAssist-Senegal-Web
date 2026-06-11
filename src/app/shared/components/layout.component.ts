import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SidebarComponent } from './sidebar.component';
import { ExpiryBannerComponent } from './expiry-banner.component';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/models';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterModule, FormsModule, SidebarComponent, ExpiryBannerComponent],
  template: `
<div class="app-wrapper">
  <!-- Overlay mobile -->
  <div *ngIf="sideOpen" class="position-fixed w-100 h-100 d-lg-none"
       style="background:rgba(0,0,0,.5);z-index:1040" (click)="sideOpen=false"></div>

  <app-sidebar [open]="sideOpen" (closed)="sideOpen=false"></app-sidebar>

  <main class="main-content">
    <app-expiry-banner></app-expiry-banner>

    <div class="topbar">
      <button class="btn btn-sm btn-light d-lg-none me-1" (click)="sideOpen=!sideOpen">
        <i class="bi bi-list fs-5"></i>
      </button>
      <div class="topbar-search d-none d-md-flex">
        <div class="input-group input-group-sm">
          <span class="input-group-text bg-light border-end-0 border-secondary-subtle">
            <i class="bi bi-search text-secondary"></i>
          </span>
          <input type="text" class="form-control border-start-0 border-secondary-subtle"
                 placeholder="Rechercher un cours..." [(ngModel)]="q" (keyup.enter)="search()">
        </div>
      </div>
      <div class="ms-auto d-flex align-items-center gap-2">
        <span *ngIf="user?.examYear" class="badge badge-pill badge-bfem d-none d-sm-inline">
          🏆 {{user?.exam}}
        </span>
        <span class="badge bg-warning-soft fw-600 px-3 py-2 d-none d-sm-inline" *ngIf="user">
          ⭐ {{user.totalPoints}} pts
        </span>
        <span class="badge bg-primary-soft fw-600 px-3 py-2" *ngIf="user">
          {{user.levelDisplayName}}
        </span>
        <div class="topbar-avatar" [routerLink]="['/profile']" *ngIf="user">{{initials}}</div>
      </div>
    </div>

    <div class="page-content fade-up">
      <router-outlet></router-outlet>
    </div>
  </main>
</div>
`
})
export class LayoutComponent implements OnInit {
  sideOpen = false;
  q = '';
  user: User | null = null;
  constructor(private auth: AuthService, private router: Router) {}
  ngOnInit() { this.auth.user$.subscribe(u => this.user = u); }
  get initials() { return this.user ? (this.user.firstName[0]+this.user.lastName[0]).toUpperCase() : ''; }
  search() { if (this.q.trim()) { this.router.navigate(['/courses'], {queryParams:{search:this.q}}); this.q=''; } }
}
