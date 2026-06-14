import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { VirtualClassroom, CreateVirtualClassroomRequest, StudentInfo, SchoolLevel } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class VirtualClassroomService {
  private api = environment.apiUrl + '/classrooms';
  constructor(private http: HttpClient) {}

  getSessions(): Observable<VirtualClassroom[]> { return this.http.get<VirtualClassroom[]>(this.api); }
  getStudentsForLevel(level: SchoolLevel): Observable<StudentInfo[]> { return this.http.get<StudentInfo[]>(`${this.api}/students`, { params: { level } }); }
  getSession(id: number): Observable<VirtualClassroom> { return this.http.get<VirtualClassroom>(`${this.api}/${id}`); }
  createSession(req: CreateVirtualClassroomRequest): Observable<VirtualClassroom> { return this.http.post<VirtualClassroom>(this.api, req); }
  startSession(id: number): Observable<VirtualClassroom> { return this.http.post<VirtualClassroom>(`${this.api}/${id}/start`, {}); }
  endSession(id: number): Observable<VirtualClassroom> { return this.http.post<VirtualClassroom>(`${this.api}/${id}/end`, {}); }
  deleteSession(id: number): Observable<void> { return this.http.delete<void>(`${this.api}/${id}`); }
}
