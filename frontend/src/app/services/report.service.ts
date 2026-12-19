import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PaginatedResponse } from '../types';

export interface DocumentItem {
  id: number;
  fileName: string;
  storage: string;
  userId: number;
  createdAt: string;
}

interface GenerateReportResponse {
  message: string;
  document?: any;
}

function decodeJwtPayload(token: string): { userId: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = atob(parts[1]);
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  private http = inject(HttpClient);

  generateReport(): Observable<GenerateReportResponse> {
    const token = localStorage.getItem('accessToken');
    const payload = decodeJwtPayload(token ?? '');
    const userId = payload?.userId;

    if (!userId) {
      return new Observable((observer) => {
        observer.error(new Error('userId не найден в токене'));
      });
    }

    const params = new HttpParams().set('userId', String(userId));
    return this.http.post<GenerateReportResponse>('/api/reports/generate', {}, { params });
  }

  downloadReport(id: string): Observable<Blob> {
    return this.http.get(`/api/reports/${id}/download`, { responseType: 'blob' });
  }

  getAllReports(page: number = 1, limit: number = 10): Observable<PaginatedResponse<DocumentItem>> {
    return this.http.get<PaginatedResponse<DocumentItem>>('/api/reports/all', {
      params: {
        page: String(page),
        limit: String(limit),
      },
    });
  }
}
