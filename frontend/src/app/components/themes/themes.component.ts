import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { finalize } from 'rxjs/operators';
import { ThemesService } from '../../services/themes.service';
import { Theme } from '../../types';

@Component({
  selector: 'app-themes',
  imports: [CommonModule],
  templateUrl: './themes.html',
  styleUrl: './themes.scss'
})
export class ThemesComponent implements OnInit {
  private themeService = inject(ThemesService);
  private cdr = inject(ChangeDetectorRef);

  themes: Theme[] = [];
  loading = false;
  intervalLink: number | null = null;

  ngOnInit() {
    this.loading = true;
    this.themeService.getAllThemes().pipe(
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (data: any) => {
        console.log(data);
        this.themes = data.map((t: Theme) => {
          if (t.picture) {
            t.imageUrl = URL.createObjectURL(t.picture);
          }
          return t;
        });
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error fetching themes:', err);
      }
    });
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleString('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  statusLabel(enabled: boolean): string {
    return enabled ? 'Включена' : 'Выключена';
  }

  refreshThemes() {
    this.loading = true;
    this.themeService.getAllThemes().pipe(
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (data: any) => {
        this.themes = data.map((t: Theme) => {
          if (t.picture) {
            t.imageUrl = URL.createObjectURL(t.picture);
          }
          return t;
        });
        this.loading = false;
        this.cdr.markForCheck();        
      },
      error: (err) => {
        console.error('Error fetching themes:', err);
      }
    });
  }

  startRefreshInterval() {
    this.intervalLink = setInterval(async () => {
      this.refreshThemes();
    });
  }

  isIntervalRunning(): boolean {
    return this.intervalLink !== null;
  }

  stopInterval() {
    if (!this.intervalLink) return;
    clearInterval(this.intervalLink);
    this.intervalLink = null;
    this.cdr.detectChanges();
  }
}
