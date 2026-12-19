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

  generatePdf() {
    this.reportService.generateReport().subscribe({
      next: (resp) => {
        console.log(resp);
        alert('Отчёт успешно сгенерирован');
        this.downloadReport(resp.document.id)
      },
      error: (err) => alert('Ошибка генерации отчёта: ' + (err.error?.message ?? err.message)),
    });
  }

  downloadReport(id: string) {
    this.reportService.downloadReport(id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report-${id}.pdf`; // Имя, с которым сохранится файл
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        alert('Отчёт успешно скачан');
      },
      error: async (err) => {
        let errorMessage = err.message;
        if (err.error instanceof Blob) {
          try {
            const text = await err.error.text();
            errorMessage = JSON.parse(text).message || errorMessage;
          } catch {}
        }
        alert('Ошибка скачивания отчёта: ' + errorMessage);
      },
    });
  }
}
