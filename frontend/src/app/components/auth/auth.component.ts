import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  FormGroup,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth-service';
import { TokenResponse } from '../../types';

@Component({
  selector: 'app-auth',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './auth.html',
  styleUrl: './auth.scss',
})
export class AuthComponent implements OnInit {
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  private http = inject(HttpClient);
  private authService = inject(AuthService);

  authForm!: FormGroup;

  submitAttempt = false;

  // labels & messages
  loginLabel = 'Логин';
  loginPlaceholder = 'Введите логин';
  loginErrors = { required: 'Поле обязательно для заполнения' };

  passwordLabel = 'Пароль';
  passwordPlaceholder = 'Введите пароль';
  passwordErrors = { required: 'Поле обязательно для заполнения' };

  ngOnInit(): void {
    this.authForm = this.fb.group({
      login: ['', [Validators.required]],
      password: ['', [Validators.required]],
    });

    this.authForm.statusChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.submitAttempt = false;
      });
  }

  get login() {
    return this.authForm.get('login');
  }

  get password() {
    return this.authForm.get('password');
  }

  onSubmit(): void {
    this.submitAttempt = true;

    if (this.authForm.valid) {
      this.http.post<TokenResponse>(
        '/api/login', 
        this.authForm.value,
        { withCredentials: true }
      )
      .subscribe({
        next: (response) => {
          console.log('auth response:', response);
          localStorage.setItem('accessToken', response.accessToken);
          if (response.user) {
            this.authService.setUser(response.user);
          }
        },
        error: (error) => {
          console.error('Registration error:', error);
        },
        complete: () => {
          this.authForm.reset();
          this.submitAttempt = false;
        }
      });
    }
  }
}
