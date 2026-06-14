import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Course, Lesson, Exercise, CreateCourseRequest, CreateLessonRequest, CreateExerciseRequest, TeacherStats } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class TeacherService {
  private api = environment.apiUrl + '/teacher';
  constructor(private http: HttpClient) {}

  getStats(): Observable<TeacherStats> { return this.http.get<TeacherStats>(`${this.api}/stats`); }

  // Courses
  getMyCourses(): Observable<Course[]> { return this.http.get<Course[]>(`${this.api}/courses`); }
  createCourse(req: CreateCourseRequest): Observable<Course> { return this.http.post<Course>(`${this.api}/courses`, req); }
  updateCourse(id: number, req: CreateCourseRequest): Observable<Course> { return this.http.put<Course>(`${this.api}/courses/${id}`, req); }
  deleteCourse(id: number): Observable<void> { return this.http.delete<void>(`${this.api}/courses/${id}`); }

  // Lessons
  getLessons(courseId: number): Observable<Lesson[]> { return this.http.get<Lesson[]>(`${this.api}/courses/${courseId}/lessons`); }
  createLesson(courseId: number, req: CreateLessonRequest): Observable<Lesson> { return this.http.post<Lesson>(`${this.api}/courses/${courseId}/lessons`, req); }
  updateLesson(lessonId: number, req: CreateLessonRequest): Observable<Lesson> { return this.http.put<Lesson>(`${this.api}/lessons/${lessonId}`, req); }
  deleteLesson(lessonId: number): Observable<void> { return this.http.delete<void>(`${this.api}/lessons/${lessonId}`); }

  // Exercises
  createExercise(lessonId: number, req: CreateExerciseRequest): Observable<Exercise> { return this.http.post<Exercise>(`${this.api}/lessons/${lessonId}/exercises`, req); }
  updateExercise(lessonId: number, exerciseId: number, req: CreateExerciseRequest): Observable<Exercise> { return this.http.put<Exercise>(`${this.api}/lessons/${lessonId}/exercises/${exerciseId}`, req); }
  deleteExercise(lessonId: number, exerciseId: number): Observable<void> { return this.http.delete<void>(`${this.api}/lessons/${lessonId}/exercises/${exerciseId}`); }
}
