import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { ChatMessage, ChatRequest, ChatResponse, RevisionSheetResponse, Language } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private api = environment.apiUrl;
  private msgsSub = new BehaviorSubject<ChatMessage[]>([]);
  messages$ = this.msgsSub.asObservable();
  sessionId: string | null = null;

  constructor(private http: HttpClient) {}

  send(req: ChatRequest): Observable<ChatResponse> {
    if (this.sessionId) req.sessionId = this.sessionId;
    return this.http.post<ChatResponse>(`${this.api}/chat/send`, req)
      .pipe(tap(r => this.sessionId = r.sessionId));
  }

  generateRevisionSheet(topic: string, subject: string, language: Language): Observable<RevisionSheetResponse> {
    return this.http.post<RevisionSheetResponse>(`${this.api}/chat/revision-sheet`, { topic, subject, language });
  }

  loadSession(id: string): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.api}/chat/sessions/${id}`)
      .pipe(tap(m => this.msgsSub.next(m)));
  }

  getSessions(): Observable<string[]> { return this.http.get<string[]>(`${this.api}/chat/sessions`); }
  toggleLike(id: number): Observable<void> { return this.http.post<void>(`${this.api}/chat/messages/${id}/like`, {}); }

  newSession(): void { this.sessionId = null; this.msgsSub.next([]); }
  push(m: ChatMessage): void { this.msgsSub.next([...this.msgsSub.value, m]); }
  get msgs(): ChatMessage[] { return this.msgsSub.value; }
  get msgsSub_() { return this.msgsSub; }
}
