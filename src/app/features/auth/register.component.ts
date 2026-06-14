import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LevelInfo, SchoolLevel, SCHOOL_LEVELS } from '../../core/models/models';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.component.html'
})
export class RegisterComponent implements OnInit {
  role: 'STUDENT'|'TEACHER'|'' = '';
  firstName=''; lastName=''; email=''; password=''; whatsapp='';
  school=''; subjectTaught=''; phone='';
  selectedLevel: SchoolLevel|'' = '';
  levels: LevelInfo[] = SCHOOL_LEVELS;
  loading=false; success=false; error=''; resending=false; registeredEmail='';
  show=false;

  get collegeLevels() { return this.levels.filter(l=>['SIXIEME','CINQUIEME','QUATRIEME','TROISIEME'].includes(l.value)); }
  get lyceeLevels()   { return this.levels.filter(l=>['SECONDE','PREMIERE','TERMINALE'].includes(l.value)); }
  get levelSubjects() { return this.levels.find(l=>l.value===this.selectedLevel)?.subjects||[]; }
  get allSubjects() {
    const set = new Set<string>();
    this.levels.forEach(l=>l.subjects.forEach(s=>set.add(s)));
    return Array.from(set).sort();
  }
  get pwdRules() {
    return [
      {label:'8 min', ok: this.password.length>=8},
      {label:'Majuscule', ok: /[A-Z]/.test(this.password)},
      {label:'Chiffre', ok: /[0-9]/.test(this.password)},
    ];
  }
  levelLabel(v: string) { return this.levels.find(l=>l.value===v)?.displayName||v; }

  constructor(private auth: AuthService) {}
  ngOnInit() { this.auth.getLevels().subscribe({next:l=>{ if(l?.length) this.levels=l; },error:()=>{}}); }

  submit() {
    this.error='';
    if (!this.role) { this.error='Choisis si tu es élève ou professeur'; return; }
    if (!this.firstName.trim()||!this.lastName.trim()) { this.error='Prénom et nom requis'; return; }
    if (!this.email.includes('@')) { this.error='Email invalide'; return; }
    if (this.password.length<8) { this.error='Mot de passe minimum 8 caractères'; return; }

    if (this.role==='STUDENT') {
      if (!this.school.trim()) { this.error="Le nom de ton école est requis"; return; }
      if (!this.selectedLevel) { this.error='Choisis ton niveau scolaire'; return; }
    } else {
      if (!this.subjectTaught) { this.error='Choisis la matière que tu enseignes'; return; }
      if (!this.phone.trim()) { this.error='Le numéro de téléphone est requis'; return; }
    }

    this.loading=true;

    const payload = this.role==='STUDENT'
      ? {firstName:this.firstName.trim(),lastName:this.lastName.trim(),email:this.email.trim(),password:this.password,
         role:'STUDENT' as const, level:this.selectedLevel as SchoolLevel, school:this.school.trim(),
         language:'FR' as const, whatsappNumber:this.whatsapp||undefined}
      : {firstName:this.firstName.trim(),lastName:this.lastName.trim(),email:this.email.trim(),password:this.password,
         role:'TEACHER' as const, subject:this.subjectTaught, phone:this.phone.trim(),
         language:'FR' as const};

    this.auth.register(payload).subscribe({
      next: ()=>{this.success=true;this.registeredEmail=this.email;this.loading=false;},
      error: e=>{this.error=e.error?.message||'Erreur inscription';this.loading=false;}
    });
  }
  resend() { this.resending=true; this.auth.resendVerification(this.registeredEmail).subscribe({next:()=>this.resending=false,error:()=>this.resending=false}); }
}
