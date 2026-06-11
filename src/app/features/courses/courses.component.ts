import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CourseService } from '../../core/services/course.service';
import { Course } from '../../core/models/models';

@Component({ selector:'app-courses', standalone:true, imports:[CommonModule,RouterModule,FormsModule,DecimalPipe], templateUrl:'./courses.component.html' })
export class CoursesComponent implements OnInit {
  courses: Course[] = [];
  subjects: string[] = [];
  activeSubject = '';
  search = '';
  loading = true;
  view: 'grid'|'list' = 'grid';

  constructor(private courseService: CourseService, private route: ActivatedRoute) {}

  ngOnInit() {
    this.courseService.getSubjects().subscribe(s => this.subjects = s);
    this.route.queryParams.subscribe(p => {
      if (p['subject']) this.activeSubject = p['subject'];
      if (p['search']) this.search = p['search'];
      this.load();
    });
  }

  load() {
    this.loading = true;
    this.courseService.getCourses(this.activeSubject || undefined, this.search || undefined).subscribe({
      next: c => { this.courses = c; this.loading = false; },
      error: () => this.loading = false
    });
  }

  filterSubject(s: string) { this.activeSubject = s; this.load(); }
  onSearch() { if (this.search.length > 2 || this.search.length === 0) this.load(); }

  icon(s: string): string {
    const m: Record<string,string> = {
      'Mathématiques':'📐',
      'Français':'📝',
      'Histoire-Géographie':'🌍',
      'Sciences de la Vie et de la Terre':'🌿',
      'Physique-Chimie':'⚗️',
      'Anglais':'🇬🇧',
      'Philosophie':'💡',
      'Arabe':'📖',
      'Éducation Civique':'🏛️',
      'EPS':'⚽',
      'Informatique':'💻',
    };
    return m[s] || '📚';
  }

  diffLabel(d: string) { return { EASY:'Facile', MEDIUM:'Intermédiaire', HARD:'Difficile' }[d] || d; }
  diffClass(d: string) { return { EASY:'bg-success-soft', MEDIUM:'bg-warning-soft', HARD:'bg-danger-soft' }[d] || ''; }
  statusLabel(s: string) { return { NOT_STARTED:'', IN_PROGRESS:'▶ En cours', COMPLETED:'✅ Terminé' }[s] || ''; }

  gradient(s: string): string {
    const m: Record<string,string> = {
      'Mathématiques':         'linear-gradient(135deg,#4f46e5,#818cf8)',
      'Français':              'linear-gradient(135deg,#10b981,#34d399)',
      'Sciences de la Vie et de la Terre': 'linear-gradient(135deg,#14b8a6,#5eead4)',
      'Physique-Chimie':       'linear-gradient(135deg,#f59e0b,#fbbf24)',
      'Histoire-Géographie':   'linear-gradient(135deg,#0ea5e9,#38bdf8)',
      'Anglais':               'linear-gradient(135deg,#6366f1,#a5b4fc)',
      'Philosophie':           'linear-gradient(135deg,#8b5cf6,#c4b5fd)',
      'Arabe':                 'linear-gradient(135deg,#059669,#34d399)',
      'Éducation Civique':     'linear-gradient(135deg,#00853F,#34d399)',
      'EPS':                   'linear-gradient(135deg,#ef4444,#f87171)',
      'Informatique':          'linear-gradient(135deg,#0891b2,#38bdf8)',
    };
    return m[s] || 'linear-gradient(135deg,#64748b,#94a3b8)';
  }
}
