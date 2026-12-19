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
}
