import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

type State = 'loading' | 'success' | 'error' | 'expired';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="auth-page">
      <div class="auth-card animate-fade-in" style="max-width:480px;text-align:center">

        <!-- CHARGEMENT -->
        <div *ngIf="state === 'loading'">
          <div class="edu-spinner mx-auto" style="border-color:rgba(255,255,255,0.2);border-top-color:#818cf8;width:48px;height:48px;border-width:4px;margin-bottom:20px"></div>
          <h2 style="color:white;font-size:1.2rem;font-weight:700;margin:0 0 8px">Vérification en cours…</h2>
          <p style="color:rgba(255,255,255,0.55);font-size:0.875rem;margin:0">Validation de ton adresse email</p>
        </div>

        <!-- SUCCÈS -->
        <div *ngIf="state === 'success'">
          <div style="font-size:4rem;margin-bottom:16px">🎉</div>
          <h2 style="color:white;font-size:1.4rem;font-weight:800;margin:0 0 10px">Email confirmé !</h2>
          <p style="color:rgba(255,255,255,0.75);font-size:0.9rem;line-height:1.7;margin:0 0 20px">
            {{ message }}
          </p>
          <div style="background:rgba(16,185,129,0.15);border:1px solid rgba(110,231,183,0.3);border-radius:12px;padding:14px;margin-bottom:20px">
            <p style="color:#6ee7b7;font-size:0.85rem;font-weight:600;margin:0">
              ✅ Ton accès est valable <strong>1 an</strong> (toute l'année scolaire)
            </p>
          </div>
          <a routerLink="/login" style="display:inline-block;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:white;text-decoration:none;padding:12px 28px;border-radius:12px;font-weight:700;font-size:0.95rem">
            🚀 Accéder à mes cours
          </a>
        </div>

        <!-- ERREUR LIEN INVALIDE -->
        <div *ngIf="state === 'error'">
          <div style="font-size:4rem;margin-bottom:16px">❌</div>
          <h2 style="color:white;font-size:1.2rem;font-weight:800;margin:0 0 10px">Lien invalide</h2>
          <p style="color:rgba(255,255,255,0.7);font-size:0.875rem;line-height:1.7;margin:0 0 20px">
            Ce lien de vérification est invalide ou a déjà été utilisé.
          </p>
          <a routerLink="/login" style="display:block;color:#818cf8;text-decoration:none;font-size:0.875rem;margin-top:12px">
            ← Retour à la connexion
          </a>
        </div>

        <!-- LIEN EXPIRÉ -->
        <div *ngIf="state === 'expired'">
          <div style="font-size:4rem;margin-bottom:16px">⏰</div>
          <h2 style="color:white;font-size:1.2rem;font-weight:800;margin:0 0 10px">Lien expiré</h2>
          <p style="color:rgba(255,255,255,0.7);font-size:0.875rem;line-height:1.7;margin:0 0 20px">
            Ce lien a expiré (valable 24h seulement).<br>
            Demande un nouveau lien de vérification.
          </p>
          <div style="margin-bottom:12px">
            <label style="display:block;color:rgba(255,255,255,0.7);font-size:0.82rem;margin-bottom:6px;text-align:left">Ton email :</label>
            <input [(ngModel)]="resendEmail" type="email" placeholder="ton@email.fr"
              style="width:100%;padding:10px 14px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.2);border-radius:10px;color:white;font-family:var(--font);outline:none;box-sizing:border-box">
          </div>
          <button (click)="resendLink()" [disabled]="resendLoading || !resendEmail"
            style="width:100%;padding:12px;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:white;border:none;border-radius:10px;cursor:pointer;font-family:var(--font);font-weight:600;font-size:0.9rem">
            {{ resendLoading ? '📤 Envoi en cours…' : '📤 Renvoyer le lien' }}
          </button>
          <div *ngIf="resendSuccess" style="background:rgba(16,185,129,0.15);border:1px solid rgba(110,231,183,0.3);border-radius:8px;padding:10px;margin-top:12px;color:#6ee7b7;font-size:0.82rem">
            ✅ Email renvoyé ! Vérifie ta boîte mail.
          </div>
          <a routerLink="/login" style="display:block;color:rgba(255,255,255,0.4);text-decoration:none;font-size:0.8rem;margin-top:14px">
            ← Retour à la connexion
          </a>
        </div>

      </div>
    </div>
  `
})
export class VerifyEmailComponent implements OnInit {
  state: State = 'loading';
  message = '';
  resendEmail = '';
  resendLoading = false;
  resendSuccess = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService
  ) {}

  ngOnInit() {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) { this.state = 'error'; return; }

    this.auth.verifyEmail(token).subscribe({
      next: (r) => {
        this.state = 'success';
        this.message = r.message;
        // Redirige automatiquement vers login après 4 secondes
        setTimeout(() => this.router.navigate(['/login']), 4000);
      },
      error: (e) => {
        const msg = e.error?.message || '';
        this.state = msg.includes('expiré') ? 'expired' : 'error';
      }
    });
  }

  resendLink() {
    if (!this.resendEmail) return;
    this.resendLoading = true;
    this.auth.resendVerification(this.resendEmail).subscribe({
      next: () => { this.resendLoading = false; this.resendSuccess = true; },
      error: () => { this.resendLoading = false; }
    });
  }
}
