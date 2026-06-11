import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Course, Lesson, Progress, SubjectInfo } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CourseService {
  private api = environment.apiUrl;
  constructor(private http: HttpClient) {}
  getCourses(subject?: string, search?: string): Observable<Course[]> {
    let p = new HttpParams();
    if (subject) p = p.set('subject', subject);
    if (search) p = p.set('search', search);
    return this.http.get<Course[]>(`${this.api}/courses`, { params: p });
  }
  getCourse(id: number): Observable<Course> { return this.http.get<Course>(`${this.api}/courses/${id}`); }
  getLessons(courseId: number): Observable<Lesson[]> { return this.http.get<Lesson[]>(`${this.api}/courses/${courseId}/lessons`); }
  completeLesson(courseId: number, lessonId: number): Observable<Progress> {
    return this.http.post<Progress>(`${this.api}/courses/${courseId}/lessons/${lessonId}/complete`, {});
  }
  getSubjects(): Observable<string[]> { return this.http.get<string[]>(`${this.api}/courses/subjects`); }
}
