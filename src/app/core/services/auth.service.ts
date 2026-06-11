import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { User, AuthResponse, LoginRequest, RegisterRequest, MessageResponse, SubjectInfo, StudentStats, LevelInfo } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = environment.apiUrl;
  private userSub = new BehaviorSubject<User | null>(this.loadUser());
  user$ = this.userSub.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  register(data: RegisterRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.api}/auth/register`, data);
  }

  login(data: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.api}/auth/login`, data).pipe(tap(r => this.store(r)));
  }

  verifyEmail(token: string): Observable<MessageResponse> {
    return this.http.get<MessageResponse>(`${this.api}/auth/verify-email`, { params: { token } });
  }

  resendVerification(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.api}/auth/resend-verification`, null, { params: { email } });
  }

  logout(): void { localStorage.clear(); this.userSub.next(null); this.router.navigate(['/login']); }

  getMe(): Observable<User> {
    return this.http.get<User>(`${this.api}/users/me`).pipe(tap(u => { this.userSub.next(u); this.saveUser(u); }));
  }

  updateProfile(data: Partial<User>): Observable<User> {
    return this.http.put<User>(`${this.api}/users/me`, data).pipe(tap(u => { this.userSub.next(u); this.saveUser(u); }));
  }

  getSubjects(): Observable<SubjectInfo[]> { return this.http.get<SubjectInfo[]>(`${this.api}/users/me/subjects`); }
  getStats(): Observable<StudentStats> { return this.http.get<StudentStats>(`${this.api}/users/me/stats`); }
  getLevels(): Observable<LevelInfo[]> { return this.http.get<LevelInfo[]>(`${this.api}/users/levels`); }

  get currentUser(): User | null { return this.userSub.value; }
  get token(): string | null { return localStorage.getItem('token'); }
  get isLoggedIn(): boolean { return !!this.token && !!this.userSub.value; }

  private store(r: AuthResponse): void {
    localStorage.setItem('token', r.token);
    localStorage.setItem('refreshToken', r.refreshToken);
    this.saveUser(r.user);
    this.userSub.next(r.user);
  }
  private saveUser(u: User): void { localStorage.setItem('user', JSON.stringify(u)); }
  private loadUser(): User | null {
    try { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null; } catch { return null; }
  }
}
