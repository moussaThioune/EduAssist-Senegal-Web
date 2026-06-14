import { Component, OnInit, SecurityContext } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { CourseService } from '../../core/services/course.service';
import { Course, Lesson, Exercise } from '../../core/models/models';
import { marked } from 'marked';

@Component({
  selector: 'app-course-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="animate-fade-in">
      <!-- Back -->
      <div style="margin-bottom:16px">
        <a routerLink="/courses" style="color:var(--muted);text-decoration:none;font-size:0.875rem;display:inline-flex;align-items:center;gap:6px">
          <i class="bi bi-arrow-left"></i> Retour aux cours
        </a>
      </div>

      <div *ngIf="loading" class="text-center py-5">
        <div class="spinner mx-auto"></div>
      </div>

      <div *ngIf="!loading && course" class="row g-4">
        <!-- Lessons Sidebar -->
        <div class="col-lg-4 col-xl-3">
          <div class="card" style="position:sticky;top:calc(64px + 16px)">
            <div class="card-header-edu">
              <h2 class="card-title" style="font-size:0.875rem"><i class="bi bi-list-ol"></i> Leçons</h2>
              <span style="font-size:0.75rem;color:var(--muted)">{{ completedCount }}/{{ lessons.length }}</span>
            </div>
            <div style="padding:8px 0;max-height:400px;overflow-y:auto">
              <div *ngFor="let l of lessons; let i = index"
                   (click)="selectLesson(l)"
                   style="padding:10px 16px;cursor:pointer;display:flex;align-items:center;gap:10px;transition:background 0.15s"
                   [style.background]="currentLesson?.id === l.id ? 'var(--bg)' : 'transparent'"
                   [style.border-left]="currentLesson?.id === l.id ? '3px solid var(--primary)' : '3px solid transparent'">
                <div style="width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;flex-shrink:0"
                     [style.background]="l.completed ? '#d1fae5' : (currentLesson?.id === l.id ? 'var(--primary)' : 'var(--bg)')"
                     [style.color]="l.completed ? '#065f46' : (currentLesson?.id === l.id ? 'white' : 'var(--muted)')">
                  <span *ngIf="l.completed">✓</span>
                  <span *ngIf="!l.completed">{{ i+1 }}</span>
                </div>
                <div style="flex:1;min-width:0">
                  <div style="font-size:0.82rem;font-weight:500;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ l.title }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Lesson Content -->
        <div class="col-lg-8 col-xl-9">
          <!-- Course Header -->
          <div class="card mb-4" style="padding:20px">
            <div style="display:flex;gap:14px;align-items:flex-start">
              <div style="width:52px;height:52px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.8rem;flex-shrink:0;background:var(--bg)">
                {{ getSubjectEmoji(course.subject) }}
              </div>
              <div style="flex:1">
                <div style="font-size:0.75rem;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">{{ course.subject }}</div>
                <h1 style="font-size:1.25rem;font-weight:800;color:var(--text);margin:0 0 6px">{{ course.title }}</h1>
                <p style="color:var(--muted);font-size:0.875rem;margin:0">{{ course.description }}</p>
              </div>
            </div>
            <div style="margin-top:14px">
              <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--muted);margin-bottom:6px">
                <span>Progression</span>
                <span style="font-weight:700;color:var(--primary)">{{ course.completionPercent }}%</span>
              </div>
              <div class="edu-progress">
                <div class="edu-progress-bar" [style.width.%]="course.completionPercent"></div>
              </div>
            </div>
          </div>

          <!-- Lesson Viewer -->
          <div *ngIf="currentLesson" class="card">
            <div class="card-header-edu" style="flex-wrap:wrap;gap:8px">
              <h2 class="card-title">{{ currentLesson.title }}</h2>
              <div style="display:flex;gap:8px">
                <a [routerLink]="['/chat']" [queryParams]="{subject: course.subject}" 
                   style="padding:6px 12px;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:white;border-radius:8px;text-decoration:none;font-size:0.8rem;font-weight:600;display:inline-flex;align-items:center;gap:5px">
                  <i class="bi bi-robot"></i> Demander à l'IA
                </a>
                <button *ngIf="!currentLesson.completed && !quizMode" (click)="completeLesson()" [disabled]="completing"
                  style="padding:6px 14px;background:var(--success);color:white;border:none;border-radius:8px;cursor:pointer;font-family:inherit;font-size:0.8rem;font-weight:600;display:inline-flex;align-items:center;gap:5px">
                  <i class="bi bi-check-circle"></i> {{ completing ? 'Validation…' : 'Marquer terminé' }}
                </button>
                <span *ngIf="currentLesson.completed" style="padding:6px 12px;background:#d1fae5;color:#065f46;border-radius:8px;font-size:0.8rem;font-weight:600">
                  ✅ Terminé
                </span>
              </div>
            </div>

            <!-- Text Lesson -->
            <div *ngIf="!quizMode" style="padding:24px">
              <div class="lesson-body" [innerHTML]="renderedContent"></div>

              <!-- Exercises CTA -->
              <div *ngIf="currentLesson.exercises && currentLesson.exercises.length > 0" style="margin-top:28px;padding:16px;background:linear-gradient(135deg,#eff6ff,#f0f9ff);border-radius:10px;border:1px solid #bfdbfe;text-align:center">
                <div style="font-size:1.5rem;margin-bottom:6px">🧠</div>
                <h4 style="font-size:1rem;font-weight:700;color:#1d4ed8;margin:0 0 6px">{{ currentLesson.exercises.length }} exercice(s) disponible(s)</h4>
                <p style="font-size:0.85rem;color:#1e40af;margin:0 0 12px">Teste ta compréhension avec des exercices interactifs !</p>
                <button (click)="startQuiz()" style="padding:10px 20px;background:#1d4ed8;color:white;border:none;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:600;font-size:0.875rem">
                  🚀 Commencer les exercices
                </button>
              </div>
            </div>

            <!-- Quiz Mode -->
            <div *ngIf="quizMode" style="padding:24px">
              <div *ngIf="!quizFinished">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
                  <h3 style="font-size:1rem;font-weight:700;color:var(--text);margin:0">
                    Question {{ quizIndex + 1 }}/{{ currentLesson.exercises.length }}
                  </h3>
                  <div class="edu-progress" style="width:120px">
                    <div class="edu-progress-bar" [style.width.%]="((quizIndex+1)/currentLesson.exercises.length)*100"></div>
                  </div>
                </div>

                <div *ngIf="currentExercise" style="background:var(--bg);border-radius:10px;padding:20px;margin-bottom:20px">
                  <span style="display:inline-block;margin-bottom:8px;padding:2px 9px;border-radius:20px;font-size:0.68rem;font-weight:700"
                    [style.background]="currentExercise.category==='CONSOLIDATION'?'#ede9fe':'#dbeafe'"
                    [style.color]="currentExercise.category==='CONSOLIDATION'?'#5b21b6':'#1e40af'">
                    {{ currentExercise.category==='CONSOLIDATION' ? '🔄 Consolidation' : '🎯 Application' }}
                  </span>
                  <p style="font-size:1rem;font-weight:600;color:var(--text);margin:0">{{ currentExercise.question }}</p>
                </div>

                <!-- QCM Options -->
                <div *ngIf="currentExercise?.type === 'QCM' || currentExercise?.type === 'TRUE_FALSE'">
                  <div *ngFor="let opt of currentExercise!.options; let i = index"
                       class="quiz-option"
                       [class.selected]="selectedAnswer === opt && !answered"
                       [class.correct]="answered && opt === currentExercise!.options[correctIndex!]"
                       [class.wrong]="answered && selectedAnswer === opt && opt !== currentExercise!.options[correctIndex!]"
                       (click)="!answered && selectAnswer(opt)">
                    <span style="width:28px;height:28px;border-radius:50%;background:var(--bg);display:flex;align-items:center;justify-content:center;font-size:0.8rem;font-weight:700;flex-shrink:0">{{ 'ABCD'[i] }}</span>
                    {{ opt }}
                  </div>
                </div>

                <!-- Short Answer -->
                <div *ngIf="currentExercise?.type === 'SHORT_ANSWER' || currentExercise?.type === 'FILL_BLANK'">
                  <input [(ngModel)]="textAnswer" placeholder="Ta réponse…" [disabled]="answered"
                    style="width:100%;padding:12px 16px;border:1.5px solid var(--border);border-radius:10px;font-family:inherit;font-size:0.9rem;color:var(--text);background:var(--card);outline:none"
                    (keyup.enter)="!answered && checkAnswer()">
                </div>

                <!-- Feedback -->
                <div *ngIf="answered" style="margin-top:16px;padding:12px 16px;border-radius:8px"
                     [style.background]="isCorrect ? '#d1fae5' : '#fee2e2'"
                     [style.color]="isCorrect ? '#065f46' : '#991b1b'">
                  <span style="font-weight:700">{{ isCorrect ? '✅ Correct !' : '❌ Pas tout à fait…' }}</span>
                </div>

                <div style="display:flex;gap:10px;margin-top:20px;justify-content:flex-end">
                  <button *ngIf="!answered" (click)="checkAnswer()" style="padding:10px 20px;background:var(--primary);color:white;border:none;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:600">
                    Valider
                  </button>
                  <button *ngIf="answered" (click)="nextQuestion()" style="padding:10px 20px;background:var(--primary);color:white;border:none;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:600">
                    {{ quizIndex < currentLesson.exercises.length - 1 ? 'Suivant →' : 'Voir le résultat' }}
                  </button>
                </div>
              </div>

              <!-- Quiz Results -->
              <div *ngIf="quizFinished" style="text-align:center;padding:20px">
                <div style="font-size:3rem;margin-bottom:12px">{{ quizScore >= 70 ? '🏆' : '💪' }}</div>
                <h3 style="font-size:1.5rem;font-weight:800;color:var(--text);margin:0 0 8px">{{ quizScore }}% de réussite</h3>
                <p style="color:var(--muted);margin:0 0 20px">{{ quizScore >= 70 ? 'Excellent travail !' : 'Continue à t\'entraîner !' }}</p>
                <div style="display:flex;gap:10px;justify-content:center">
                  <button (click)="quizMode=false;quizFinished=false" style="padding:10px 20px;background:var(--bg);border:1px solid var(--border);color:var(--text);border-radius:8px;cursor:pointer;font-family:inherit">
                    Revoir la leçon
                  </button>
                  <button (click)="restartQuiz()" style="padding:10px 20px;background:var(--primary);color:white;border:none;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:600">
                    Recommencer
                  </button>
                </div>
              </div>
            </div>

            <!-- Navigation -->
            <div *ngIf="!quizMode" style="padding:16px 24px;border-top:1px solid var(--border);display:flex;justify-content:space-between">
              <button (click)="prevLesson()" [disabled]="lessonIndex <= 0"
                style="padding:8px 16px;background:var(--bg);border:1px solid var(--border);color:var(--text);border-radius:8px;cursor:pointer;font-family:inherit;font-size:0.875rem;display:flex;align-items:center;gap:6px;opacity:1"
                [style.opacity]="lessonIndex <= 0 ? '0.4' : '1'">
                <i class="bi bi-arrow-left"></i> Précédent
              </button>
              <button (click)="nextLesson()" [disabled]="lessonIndex >= lessons.length - 1"
                style="padding:8px 16px;background:var(--primary);color:white;border:none;border-radius:8px;cursor:pointer;font-family:inherit;font-size:0.875rem;display:flex;align-items:center;gap:6px"
                [style.opacity]="lessonIndex >= lessons.length - 1 ? '0.4' : '1'">
                Suivant <i class="bi bi-arrow-right"></i>
              </button>
            </div>
          </div>

          <!-- No lessons -->
          <div *ngIf="!currentLesson && lessons.length === 0" class="empty-state edu-card">
            <i class="bi bi-journal-x"></i>
            <h5>Aucune leçon disponible</h5>
            <p>Ce cours sera bientôt disponible</p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CourseDetailComponent implements OnInit {
  course: Course | null = null;
  lessons: Lesson[] = [];
  currentLesson: Lesson | null = null;
  lessonIndex = 0;
  renderedContent: SafeHtml = '';
  loading = true;
  completing = false;

  // Quiz
  quizMode = false;
  quizIndex = 0;
  quizScore = 0;
  quizFinished = false;
  selectedAnswer = '';
  textAnswer = '';
  answered = false;
  isCorrect = false;
  correctIndex: number | null = null;
  correctCount = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private courseSvc: CourseService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.router.navigate(['/courses']); return; }

    this.courseSvc.getCourse(+id).subscribe({
      next: c => {
        this.course = c;
        this.loadLessons(+id);
      },
      error: () => this.router.navigate(['/courses'])
    });
  }

  loadLessons(courseId: number) {
    this.courseSvc.getLessons(courseId).subscribe({
      next: l => {
        this.lessons = l;
        if (l.length > 0) this.selectLesson(l[0]);
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  selectLesson(l: Lesson) {
    this.currentLesson = l;
    this.lessonIndex = this.lessons.indexOf(l);
    this.quizMode = false;
    this.quizFinished = false;
    this.renderContent(l.content);
  }

  renderContent(md: string) {
    const html = marked.parse(md || '') as string;
    this.renderedContent = this.sanitizer.bypassSecurityTrustHtml(html);
  }

  completeLesson() {
    if (!this.course || !this.currentLesson) return;
    this.completing = true;
    this.courseSvc.completeLesson(this.course.id, this.currentLesson.id).subscribe({
      next: () => {
        if (this.currentLesson) this.currentLesson.completed = true;
        this.course!.completionPercent = Math.min(100, Math.round((this.completedCount / this.lessons.length) * 100));
        this.completing = false;
      },
      error: () => this.completing = false
    });
  }

  get completedCount(): number { return this.lessons.filter(l => l.completed).length; }

  prevLesson() { if (this.lessonIndex > 0) this.selectLesson(this.lessons[this.lessonIndex - 1]); }
  nextLesson() { if (this.lessonIndex < this.lessons.length - 1) this.selectLesson(this.lessons[this.lessonIndex + 1]); }

  // Quiz
  startQuiz() { this.quizMode = true; this.quizIndex = 0; this.quizScore = 0; this.correctCount = 0; this.quizFinished = false; this.resetQuestion(); }
  restartQuiz() { this.quizIndex = 0; this.quizScore = 0; this.correctCount = 0; this.quizFinished = false; this.resetQuestion(); }
  resetQuestion() { this.selectedAnswer = ''; this.textAnswer = ''; this.answered = false; this.isCorrect = false; this.correctIndex = null; }

  get currentExercise(): Exercise | null {
    return this.currentLesson?.exercises?.[this.quizIndex] || null;
  }

  selectAnswer(opt: string) { this.selectedAnswer = opt; }

  checkAnswer() {
    const ex = this.currentExercise;
    if (!ex) return;
    this.answered = true;
    const userAns = (ex.type === 'SHORT_ANSWER' || ex.type === 'FILL_BLANK') ? this.textAnswer.trim().toLowerCase() : this.selectedAnswer;
    const correct = ex.correctAnswer?.toLowerCase() || '';
    this.isCorrect = userAns === correct || userAns.includes(correct) || correct.includes(userAns);
    if (this.isCorrect) this.correctCount++;
    // Mark correct option index for QCM
    if (ex.type === 'QCM' || ex.type === 'TRUE_FALSE') {
      this.correctIndex = ex.options.findIndex(o => o.toLowerCase() === correct);
    }
  }

  nextQuestion() {
    if (!this.currentLesson) return;
    if (this.quizIndex < this.currentLesson.exercises.length - 1) {
      this.quizIndex++;
      this.resetQuestion();
    } else {
      this.quizScore = Math.round((this.correctCount / this.currentLesson.exercises.length) * 100);
      this.quizFinished = true;
    }
  }

  getSubjectEmoji(s: string): string {
    const m: Record<string, string> = { 'Mathématiques': '📐', 'Français': '📝', 'Histoire-Géographie': '🌍', 'SVT': '🧬', 'Physique-Chimie': '⚗️', 'Anglais': '🇬🇧', 'Espagnol': '🇪🇸' };
    return m[s] || '📚';
  }
}
