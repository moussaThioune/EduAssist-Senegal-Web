import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LevelInfo, SchoolLevel } from '../../core/models/models';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.component.html'
})
export class RegisterComponent implements OnInit {
  step = 1;
  firstName=''; lastName=''; email=''; password=''; whatsapp='';
  selectedLevel: SchoolLevel|'' = '';
  levels: LevelInfo[] = [];
  loading=false; success=false; error=''; resending=false; registeredEmail='';
  show=false;

  get collegeLevels() { return this.levels.filter(l=>['SIXIEME','CINQUIEME','QUATRIEME','TROISIEME'].includes(l.value)); }
  get lyceeLevels()   { return this.levels.filter(l=>['SECONDE','PREMIERE','TERMINALE'].includes(l.value)); }
  get levelSubjects() { return this.levels.find(l=>l.value===this.selectedLevel)?.subjects||[]; }
  get pwdRules() {
    return [
      {label:'8 min', ok: this.password.length>=8},
      {label:'Majuscule', ok: /[A-Z]/.test(this.password)},
      {label:'Chiffre', ok: /[0-9]/.test(this.password)},
    ];
  }
  levelLabel(v: string) { return this.levels.find(l=>l.value===v)?.displayName||v; }

  constructor(private auth: AuthService) {}
  ngOnInit() { this.auth.getLevels().subscribe({next:l=>this.levels=l,error:()=>{}}); }

  next() {
    this.error='';
    if (!this.firstName.trim()||!this.lastName.trim()) { this.error='Prénom et nom requis'; return; }
    if (!this.email.includes('@')) { this.error='Email invalide'; return; }
    if (this.password.length<8) { this.error='Mot de passe minimum 8 caractères'; return; }
    this.step=2;
  }

  submit() {
    if (!this.selectedLevel) { this.error='Choisis ton niveau scolaire'; return; }
    this.loading=true; this.error='';
    this.auth.register({firstName:this.firstName.trim(),lastName:this.lastName.trim(),email:this.email.trim(),password:this.password,level:this.selectedLevel as SchoolLevel,language:'FR',whatsappNumber:this.whatsapp||undefined}).subscribe({
      next: ()=>{this.success=true;this.registeredEmail=this.email;this.loading=false;},
      error: e=>{this.error=e.error?.message||'Erreur inscription';this.loading=false;}
    });
  }
  resend() { this.resending=true; this.auth.resendVerification(this.registeredEmail).subscribe({next:()=>this.resending=false,error:()=>this.resending=false}); }
}
