import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, forkJoin, map, mergeMap, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ThemesService {
  private apiUrl = '/api/themes';
  private themesSubject = new BehaviorSubject<any[]>([]);

  constructor(private http: HttpClient) {}

  setTheme(themeName: string) {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const options = {
      headers,
      withCredentials: true
    };
    return this.http.post(this.apiUrl, { theme: themeName }, options);
  }

  getAllThemes(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl).pipe(
      mergeMap(themes => {
        const imageRequests = themes.map(theme => {
          return theme.image
            ? this.http
                .get(`/api/themes/image/${theme.image}`, { responseType: 'blob' })
                .pipe(catchError(() => of(null)))
            : of(null);
        });
        return forkJoin(imageRequests).pipe(
          map(images => themes.map((theme, i) => ({ ...theme, picture: images[i] })))
        );
      })
    );
  }

  getEnabledThemes(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl + '/enabled-themes');
  }

  loadThemes() {
    return this.getAllThemes().subscribe({
      next: (themes) => this.themesSubject.next(themes)
    });
  }

  getThemes(): Observable<any[]> {
    return this.themesSubject.asObservable();
  }
}
