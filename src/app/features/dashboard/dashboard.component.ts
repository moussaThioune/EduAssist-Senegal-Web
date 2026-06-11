import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CourseService } from '../../core/services/course.service';
import { User, Course, SubjectInfo, StudentStats } from '../../core/models/models';

@Component({
  selector: 'app-dashboard', standalone: true,
  imports: [CommonModule, RouterModule, DecimalPipe],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  user: User | null = null;
  courses: Course[] = [];
  subjects: SubjectInfo[] = [];
  stats: StudentStats | null = null;
  loadingCourses = true;
  loadingSubjects = true;

  constructor(private auth: AuthService, private courseSvc: CourseService) {}

  ngOnInit() {
    this.auth.user$.subscribe(u => this.user = u);
    this.courseSvc.getCourses().subscribe({ next: c => { this.courses = c.slice(0,6); this.loadingCourses = false; }, error: () => this.loadingCourses = false });
    this.auth.getSubjects().subscribe({ next: s => { this.subjects = s; this.loadingSubjects = false; }, error: () => this.loadingSubjects = false });
    this.auth.getStats().subscribe({ next: s => this.stats = s, error: () => {} });
  }

  get greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  }

  subjectEmoji(s: string): string {
    const m: Record<string,string> = {'Mathématiques':'📐','Français':'📝','Histoire-Géographie':'🌍','Sciences de la Vie et de la Terre':'🌿','Physique-Chimie':'⚗️','Anglais':'🇬🇧','Philosophie':'💡','Arabe':'📖','Éducation Civique':'🏛️','EPS':'⚽','Informatique':'💻'};
    return m[s] || '📚';
  }

  gradient(s: string): string {
    const m: Record<string,string> = {'Mathématiques':'linear-gradient(135deg,#4f46e5,#818cf8)','Français':'linear-gradient(135deg,#10b981,#34d399)','Sciences de la Vie et de la Terre':'linear-gradient(135deg,#14b8a6,#5eead4)','Physique-Chimie':'linear-gradient(135deg,#f59e0b,#fbbf24)','Histoire-Géographie':'linear-gradient(135deg,#0ea5e9,#38bdf8)','Anglais':'linear-gradient(135deg,#6366f1,#a5b4fc)','Philosophie':'linear-gradient(135deg,#8b5cf6,#c4b5fd)','Arabe':'linear-gradient(135deg,#059669,#34d399)','Éducation Civique':'linear-gradient(135deg,#00853F,#34d399)','EPS':'linear-gradient(135deg,#ef4444,#f87171)','Informatique':'linear-gradient(135deg,#0891b2,#38bdf8)'};
    return m[s] || 'linear-gradient(135deg,#64748b,#94a3b8)';
  }
}
