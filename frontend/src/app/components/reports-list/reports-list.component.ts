import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReportService, DocumentItem } from '../../services/report.service';
import { PaginatedResponse, PaginationMeta } from '../../types';

@Component({
  selector: 'app-reports-list',
  imports: [CommonModule],
  templateUrl: './reports-list.html',
  styleUrl: './reports-list.scss',
})
export class ReportsListComponent implements OnInit {
  documents: DocumentItem[] = [];
  meta: PaginationMeta | null = null;
  loading = false;
  error: string | null = null;
  currentPage = 1;
  limit = 3;

  cdr = inject(ChangeDetectorRef);

  constructor(private reportService: ReportService) {}

  ngOnInit() {
    this.loadReports(this.currentPage);
  }

  loadReports(page: number) {
    this.loading = true;
    this.error = null;
    this.currentPage = page;
    this.reportService.getAllReports(page, this.limit).subscribe({
      next: (response: PaginatedResponse<DocumentItem>) => {
        this.documents = response.data;
        this.meta = response.meta;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Ошибка загрузки отчётов';
        this.loading = false;
      },
    });
  }

  prevPage() {
    if (this.meta?.hasPrevPage) {
      this.loadReports(this.currentPage - 1);
    }
  }

  nextPage() {
    if (this.meta?.hasNextPage) {
      this.loadReports(this.currentPage + 1);
    }
  }

  download(id: number) {
    this.reportService.downloadReport(String(id)).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report-${id}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      },
      error: () => {
        this.error = 'Ошибка загрузки файла';
      },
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
}
