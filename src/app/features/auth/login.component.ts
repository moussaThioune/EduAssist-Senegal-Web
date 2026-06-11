import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.component.html'
})
export class LoginComponent implements OnInit {
  form!: FormGroup;
  loading = false;
  error = '';
  errorType: 'auth' | 'unverified' | 'expired' | '' = '';
  show = false;
  resending = false;
  resendSuccess = false;

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  ngOnInit() {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  get f() { return this.form.controls; }

  demo() { this.form.patchValue({ email: 'fatou@test.sn', password: 'Test@1234' }); }
  demoAdmin() { this.form.patchValue({ email: 'admin@eduassist.sn', password: 'Admin@2024' }); }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true; this.error = ''; this.errorType = '';
    this.auth.login(this.form.value).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => {
        const msg: string = e?.error?.message || 'Identifiants incorrects.';
        this.error = msg;
        if (msg.includes('vérifié') || msg.includes('confirmé')) this.errorType = 'unverified';
        else if (msg.includes('expiré')) this.errorType = 'expired';
        else this.errorType = 'auth';
        this.loading = false;
      }
    });
  }

  resendVerification() {
    const email = this.form.value.email;
    if (!email) return;
    this.resending = true;
    this.auth.resendVerification(email).subscribe({
      next: () => { this.resending = false; this.resendSuccess = true; },
      error: () => this.resending = false
    });
  }
}
