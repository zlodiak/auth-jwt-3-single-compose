import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { TokenResponse, User } from '../types';

interface AuthMeResponse {
  login: string;
  role: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();

  getUser(): User | null {
    return this.userSubject.value;
  }

  setUser(user: User | null): void {
    this.userSubject.next(user);
  }

  getAccessToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  refreshToken(): Observable<TokenResponse> {
    const refreshToken = localStorage.getItem('refreshToken');
    return this.http.post<TokenResponse>('/api/refresh-token', { refreshToken }, { withCredentials: true }).pipe(
      tap((token) => this.saveaccessToken(token.accessToken))
    );
  }

  saveaccessToken(accessToken: string): void {
    if (accessToken.length) {
      localStorage.setItem('accessToken', accessToken);
    }
  }

  initialize(): Observable<User | null> {
    const token = this.getAccessToken();
    if (!token) {
      return new Observable((observer) => observer.next(null));
    }
    return this.http
      .get<AuthMeResponse>('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
      .pipe(
        tap((response) => {
          this.setUser({ login: response.login, role: response.role });
          console.log('Auth initialized:', { login: response.login, role: response.role });
        })
      );
  }

  logout(): void {
    this.http.post('/api/logout', {}, { withCredentials: true }).subscribe({
      complete: () => {
        localStorage.removeItem('accessToken');
        this.setUser(null);
        this.router.navigate(['/login']);
      }
    });
  }
}
