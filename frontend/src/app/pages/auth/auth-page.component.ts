import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  standalone: true,
  selector: 'app-auth-page',
  imports: [CommonModule, FormsModule],
  template: `
    <section class="grid grid-2">
      <article class="card">
        <h2 class="section-title">Register User</h2>
        <div class="form-row">
          <input [(ngModel)]="register.fullName" placeholder="Full name" />
          <input [(ngModel)]="register.email" placeholder="Email" />
          <input [(ngModel)]="register.password" placeholder="Password" type="password" />
          <select [(ngModel)]="register.role">
            <option *ngFor="let role of roles" [value]="role">{{ role }}</option>
          </select>
          <select [(ngModel)]="register.membershipPlanId">
            <option [ngValue]="null">No membership</option>
            <option *ngFor="let plan of memberships" [ngValue]="plan.id">{{ plan.name }}</option>
          </select>
          <button (click)="registerUser()">Register</button>
        </div>
        <p class="small">{{ registerResult }}</p>
      </article>

      <article class="card">
        <h2 class="section-title">Login</h2>
        <div class="form-row" *ngIf="!auth.isLoggedIn()">
          <input [(ngModel)]="login.email" placeholder="Email" />
          <input [(ngModel)]="login.password" placeholder="Password" type="password" />
          <button (click)="loginUser()">Login</button>
        </div>
        <div class="form-row" *ngIf="auth.isLoggedIn()">
          <button (click)="logout()">Logout</button>
        </div>
        <pre class="small">{{ authToken }}</pre>
      </article>
    </section>
  `
})
export class AuthPageComponent implements OnInit {
  memberships: Array<any> = [];
  authToken = '';
  registerResult = '';

  roles = [
    'STUDENT',
    'RESEARCHER',
    'EDUCATOR',
    'COURSE_CREATOR',
    'TUTOR',
    'INSTITUTION',
    'SELLER',
    'ADMIN',
    'MODERATOR'
  ];

  register = {
    fullName: 'Demo User',
    email: 'demo.user@digitallibrary.org',
    password: 'Password123!',
    role: 'STUDENT',
    membershipPlanId: null as string | null
  };

  login = {
    email: 'demo.user@digitallibrary.org',
    password: 'Password123!'
  };

  constructor(
    private readonly api: ApiService,
    readonly auth: AuthService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.api.get<Array<any>>('/memberships').subscribe((result) => {
      this.memberships = result;
    });
  }

  registerUser(): void {
    this.api.post<any>('/auth/register', this.register).subscribe({
      next: (result) => (this.registerResult = JSON.stringify(result)),
      error: (err) => (this.registerResult = err.error?.message ?? 'Registration failed')
    });
  }

  loginUser(): void {
    this.api.post<any>('/auth/login', this.login).subscribe({
      next: (result) => {
        this.authToken = result.accessToken;
        this.auth.setToken(result.accessToken, {
          userId: result.userId,
          fullName: result.fullName,
          email: result.email,
          role: result.role
        });
        this.router.navigate(['/library']);
      },
      error: (err) => (this.authToken = err.error?.message ?? 'Login failed')
    });
  }

  logout(): void {
    this.auth.logout();
    this.authToken = '';
    this.router.navigate(['/auth']);
  }
}

