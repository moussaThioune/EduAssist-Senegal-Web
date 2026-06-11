import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-expiry-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
<div *ngIf="showBanner" style="background:linear-gradient(135deg,#92400e,#b45309);color:#fff;padding:.625rem 1.5rem;display:flex;align-items:center;gap:.75rem;flex-wrap:wrap;font-size:.825rem">
  <i class="bi bi-exclamation-triangle-fill flex-shrink-0"></i>
  <span class="flex-grow-1">
    <strong>Ton accès expire {{daysLeft<=7?'dans '+daysLeft+' jour'+(daysLeft>1?'s':''):'bientôt'}}</strong>
    — le {{expiryDate}}. Contacte ton établissement pour renouveler.
  </span>
</div>
`
})
export class ExpiryBannerComponent implements OnInit {
  daysLeft = 0; expiryDate = ''; showBanner = false;
  constructor(private auth: AuthService) {}
  ngOnInit() {
    this.auth.user$.subscribe(u => {
      if (u?.daysUntilExpiry != null) this.daysLeft = u.daysUntilExpiry;
      if (u?.accountExpiresAt) this.expiryDate = new Date(u.accountExpiresAt).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
      this.showBanner = !!u && u.role==='STUDENT' && this.daysLeft<=30 && this.daysLeft>0;
    });
  }
}
