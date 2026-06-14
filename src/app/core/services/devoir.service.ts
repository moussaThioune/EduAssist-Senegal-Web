import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Devoir, CreateDevoirRequest, SubmitDevoirRequest, SubmissionResult,
  SubmissionSummary, BulkImportRequest, BulkImportResult, SubmitCorrectionRequest
} from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DevoirService {
  private api = environment.apiUrl;
  constructor(private http: HttpClient) {}

  getDevoirs(): Observable<Devoir[]> { return this.http.get<Devoir[]>(`${this.api}/devoirs`); }
  getDevoir(id: number): Observable<Devoir> { return this.http.get<Devoir>(`${this.api}/devoirs/${id}`); }
  createDevoir(req: CreateDevoirRequest): Observable<Devoir> { return this.http.post<Devoir>(`${this.api}/devoirs`, req); }
  updateDevoir(id: number, req: CreateDevoirRequest): Observable<Devoir> { return this.http.put<Devoir>(`${this.api}/devoirs/${id}`, req); }
  deleteDevoir(id: number): Observable<void> { return this.http.delete<void>(`${this.api}/devoirs/${id}`); }

  submitDevoir(id: number, req: SubmitDevoirRequest): Observable<SubmissionResult> {
    return this.http.post<SubmissionResult>(`${this.api}/devoirs/${id}/submit`, req);
  }
  getResult(id: number): Observable<SubmissionResult> { return this.http.get<SubmissionResult>(`${this.api}/devoirs/${id}/result`); }

  getSubmissions(id: number): Observable<SubmissionSummary[]> {
    return this.http.get<SubmissionSummary[]>(`${this.api}/devoirs/${id}/submissions`);
  }
  getSubmissionDetail(id: number, submissionId: number): Observable<SubmissionResult> {
    return this.http.get<SubmissionResult>(`${this.api}/devoirs/${id}/submissions/${submissionId}`);
  }
  bulkImport(id: number, req: BulkImportRequest): Observable<BulkImportResult> {
    return this.http.post<BulkImportResult>(`${this.api}/devoirs/${id}/submissions/bulk`, req);
  }
  submitCorrection(id: number, submissionId: number, req: SubmitCorrectionRequest): Observable<SubmissionResult> {
    return this.http.put<SubmissionResult>(`${this.api}/devoirs/${id}/submissions/${submissionId}/correction`, req);
  }
}
