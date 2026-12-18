import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { NgIf } from '@angular/common';
import { SlicePipe, DatePipe, UpperCasePipe } from '@angular/common';
import { UsersService } from '../../services/users.service';
import { UserItem, PaginatedResponse, PaginationMeta } from '../../types';

interface PageExItem {
  id: number;
  category: string;
  title: string;
  author: string;
  imageUrl: string;
  seeMoreText: string;
}

@Component({
  selector: 'app-page-ex',
  imports: [NgIf, SlicePipe, DatePipe, UpperCasePipe],
  templateUrl: './page-ex.html',
  styleUrl: './page-ex.scss'
})
export class PageExComponent implements OnInit {
  items: PageExItem[] = [
    {
      id: 1,
      category: 'Category',
      title: 'Keys to writing copy that actually converts and sells users',
      author: 'Author name',
      imageUrl: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=540&h=540&fit=crop',
      seeMoreText: 'See More ›'
    },
    {
      id: 2,
      category: 'Category',
      title: 'How to build a great product with a small team',
      author: 'Jane Smith',
      imageUrl: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=540&h=540&fit=crop',
      seeMoreText: 'See More ›'
    },
    {
      id: 3,
      category: 'Category',
      title: 'Design systems: scaling your UI consistently',
      author: 'John Doe',
      imageUrl: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=540&h=540&fit=crop',
      seeMoreText: 'See More ›'
    },
    {
      id: 4,
      category: 'Category',
      title: 'The future of remote work and collaboration tools',
      author: 'Alice Johnson',
      imageUrl: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=540&h=540&fit=crop',
      seeMoreText: 'See More ›'
    }
  ];

  users: UserItem[] = [];
  currentPage = 1;
  itemsPerPage = 10;
  totalItems = 0;
  totalPages = 0;
  loading = false;
  error: string | null = null;

  constructor(private usersService: UsersService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(page: number = 1): void {
    this.loading = true;
    this.error = null;
    this.usersService.getUsers(page, this.itemsPerPage).subscribe({
      next: (response: PaginatedResponse<UserItem>) => {
        this.users = response.data;
        this.currentPage = response.meta.currentPage;
        this.totalItems = response.meta.totalItems;
        this.totalPages = response.meta.totalPages;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = 'Ошибка загрузки пользователей';
        this.loading = false;
        console.error(err);
      }
    });
  }

  onPageChange(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.loadUsers(page);
    }
  }

  get pageNumbers(): number[] {
    const pages: number[] = [];
    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(this.totalPages, this.currentPage + 2);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  get meta(): PaginationMeta {
    return {
      totalItems: this.totalItems,
      totalPages: this.totalPages,
      currentPage: this.currentPage,
      itemsPerPage: this.itemsPerPage,
      hasNextPage: this.currentPage < this.totalPages,
      hasPrevPage: this.currentPage > 1
    };
  }
}
