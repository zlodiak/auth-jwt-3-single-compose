import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UsersService } from '../../services/users.service';
import { UserItem, PaginatedResponse } from '../../types';

@Component({
  selector: 'app-users',
  imports: [CommonModule],
  templateUrl: './users.html',
  styleUrl: './users.scss'
})
export class UsersComponent implements OnInit {
  users: UserItem[] = [];
  loading = false;
  error: string | null = null;

  constructor(private usersService: UsersService) {}

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.loading = true;
    this.error = null;
    this.usersService.getUsers().subscribe({
      next: (response: PaginatedResponse<UserItem>) => {
        this.users = response.data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Ошибка загрузки пользователей';
        this.loading = false;
      }
    });
  }
}
