import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule, JsonPipe, NgFor, NgIf } from '@angular/common';

@Component({
  selector: 'app-area1',
  imports: [CommonModule, JsonPipe],
  templateUrl: './area1.html',
  styleUrl: './area1.scss',
})
export class Area1 implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  data: { message: string } = { message: '' };
  loading = false;
  error: any;

  ngOnInit(): void {
    this.http.get('/api/area1').subscribe({
      next: (response: any) => {
        this.data = response;
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.error = err;
        this.cdr.markForCheck();
      }
    });
  }
}
