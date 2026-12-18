import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PaginatedResponse, UserItem } from '../types';

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  private apiUrl = '/api/users';

  constructor(private http: HttpClient) {}

  getUsers(page: number = 1, limit: number = 10): Observable<PaginatedResponse<UserItem>> {
    return this.http.get<PaginatedResponse<UserItem>>(this.apiUrl, {
      params: {
        page: String(page),
        limit: String(limit)
      }
    });
  }
}
