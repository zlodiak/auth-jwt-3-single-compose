import { Component, inject } from '@angular/core';
import { ReportService } from '../../services/report.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-time-page',
  imports: [],
  templateUrl: './time-page.html',
  styleUrl: './time-page.scss'
})
export class TimePageComponent {
  private reportService = inject(ReportService);

  showCurrentTime(): void {
    const now = new Date();
    const formatted = now.toLocaleString('ru-RU', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    alert(formatted);
  }
}
