import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CourseService } from '../../core/services/course.service';
import { TeacherService } from '../../core/services/teacher.service';
import { VirtualClassroomService } from '../../core/services/virtual-classroom.service';
import { User, Course, SubjectInfo, StudentStats, TeacherStats, VirtualClassroom } from '../../core/models/models';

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

  // Tableau de bord professeur / admin
  teacherStats: TeacherStats | null = null;
  myCourses: Course[] = [];
  myClassrooms: VirtualClassroom[] = [];
  loadingMyCourses = true;
  loadingMyClassrooms = true;

  constructor(
    private auth: AuthService, private courseSvc: CourseService,
    private teacherSvc: TeacherService, private classroomSvc: VirtualClassroomService
  ) {}

  ngOnInit() {
    this.auth.user$.subscribe(u => {
      this.user = u;
      if (u && u.role !== 'STUDENT' && !this.teacherStats) this.loadTeacherDashboard();
    });
    if (this.auth.currentUser?.role === 'STUDENT') {
      this.courseSvc.getCourses().subscribe({ next: c => { this.courses = c.slice(0,6); this.loadingCourses = false; }, error: () => this.loadingCourses = false });
      this.auth.getSubjects().subscribe({ next: s => { this.subjects = s; this.loadingSubjects = false; }, error: () => this.loadingSubjects = false });
      this.auth.getStats().subscribe({ next: s => this.stats = s, error: () => {} });
    }
  }

  private loadTeacherDashboard() {
    this.teacherSvc.getStats().subscribe({ next: s => this.teacherStats = s, error: () => {} });
    this.teacherSvc.getMyCourses().subscribe({ next: c => { this.myCourses = c.slice(0,6); this.loadingMyCourses = false; }, error: () => this.loadingMyCourses = false });
    this.classroomSvc.getSessions().subscribe({ next: s => { this.myClassrooms = s.slice(0,5); this.loadingMyClassrooms = false; }, error: () => this.loadingMyClassrooms = false });
  }

  get greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  }

  /** Fiches de révision désactivées pour le collège (6e, 5e, 4e, 3e) */
  get showRevisionSheet() {
    const collegeLevels: string[] = ['SIXIEME', 'CINQUIEME', 'QUATRIEME', 'TROISIEME'];
    return !this.user?.level || !collegeLevels.includes(this.user.level);
  }

  subjectEmoji(s: string): string {
    const m: Record<string,string> = {'Mathématiques':'📐','Français':'📝','Histoire-Géographie':'🌍','Sciences de la Vie et de la Terre':'🌿','Physique-Chimie':'⚗️','Anglais':'🇬🇧','Philosophie':'💡','Arabe':'📖','Éducation Civique':'🏛️','EPS':'⚽','Informatique':'💻'};
    return m[s] || '📚';
  }

  gradient(s: string): string {
    const m: Record<string,string> = {'Mathématiques':'linear-gradient(135deg,#4f46e5,#818cf8)','Français':'linear-gradient(135deg,#10b981,#34d399)','Sciences de la Vie et de la Terre':'linear-gradient(135deg,#14b8a6,#5eead4)','Physique-Chimie':'linear-gradient(135deg,#f59e0b,#fbbf24)','Histoire-Géographie':'linear-gradient(135deg,#0ea5e9,#38bdf8)','Anglais':'linear-gradient(135deg,#6366f1,#a5b4fc)','Philosophie':'linear-gradient(135deg,#8b5cf6,#c4b5fd)','Arabe':'linear-gradient(135deg,#059669,#34d399)','Éducation Civique':'linear-gradient(135deg,#00853F,#34d399)','EPS':'linear-gradient(135deg,#ef4444,#f87171)','Informatique':'linear-gradient(135deg,#0891b2,#38bdf8)'};
    return m[s] || 'linear-gradient(135deg,#64748b,#94a3b8)';
  }

  classroomStatusLabel(st: string): string { return {SCHEDULED:'🕒 Programmée', LIVE:'🟢 En direct', ENDED:'⚪ Terminée'}[st] || st; }
  classroomStatusBg(st: string): string { return {SCHEDULED:'#fef3c7', LIVE:'#d1fae5', ENDED:'#f3f4f6'}[st] || '#f3f4f6'; }
  classroomStatusColor(st: string): string { return {SCHEDULED:'#92400e', LIVE:'#065f46', ENDED:'#6b7280'}[st] || '#6b7280'; }
}
