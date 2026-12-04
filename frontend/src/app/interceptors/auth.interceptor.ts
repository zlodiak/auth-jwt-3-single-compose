import { inject, Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse,
} from '@angular/common/http';
import { catchError, switchMap, BehaviorSubject, filter, throwError, take } from 'rxjs';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth-service';

let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  authService = inject(AuthService);

  intercept(
    req: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    const token = this.authService.getAccessToken();

    const authReq = token
      ? addToken(req, token)
      : req;

    return next.handle(authReq).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          if (!isRefreshing) {
            isRefreshing = true;
            refreshTokenSubject.next(null);

            return this.authService.refreshToken().pipe(
              switchMap((tokens) => {
                isRefreshing = false;
                localStorage.setItem('accessToken', tokens.accessToken);
                refreshTokenSubject.next(tokens.accessToken);
                const clonedRequest = authReq.clone({
                  setHeaders: { Authorization: `Bearer ${tokens.accessToken}` }
                });
                return next.handle(clonedRequest);
              }),
              catchError((err) => {
                isRefreshing = false;
                refreshTokenSubject.next(null);
                this.authService.logout();
                return throwError(() => err);
              })
            );
          } else {
            return refreshTokenSubject.pipe(
              filter((token) => token !== null),
              take(1),
              switchMap((token) => {
                const clonedRequest = authReq.clone({
                  setHeaders: { Authorization: `Bearer ${token!}` }
                });
                return next.handle(clonedRequest);
              })
            );
          }
        }
        return throwError(() => error);
      })
    );
  }
}

function addToken(request: HttpRequest<unknown>, token: string) {
  return request.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  });
}
