import { CommonModule } from '@angular/common';
import { Component, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

type AuthMode = 'login' | 'register';
type PublicRole = 'STUDENT' | 'RESEARCHER' | 'EDUCATOR' | 'COURSE_CREATOR' | 'TUTOR' | 'INSTITUTION' | 'SELLER';

interface AuthResponse {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  accessToken: string;
}

@Component({
  standalone: true,
  selector: 'app-auth-page',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './auth-page.component.html',
  styleUrls: ['./auth-page.component.css']
})
export class AuthPageComponent {
  readonly mode: AuthMode;
  login = { email: '', password: '' };
  register = { fullName: '', email: '', password: '', role: '' as PublicRole | '' };
  registerTermsAccepted = false;
  showLoginPassword = false;
  showRegisterPassword = false;
  submitting = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private readonly api: ApiService,
    readonly auth: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly destroyRef: DestroyRef
  ) {
    this.mode = this.route.snapshot.routeConfig?.path === 'register' ? 'register' : 'login';
    const navigation = this.router.getCurrentNavigation();
    const state = navigation ? navigation.extras.state : window.history.state;
    if (this.mode === 'login' && state?.['registrationSuccess']) {
      this.successMessage = 'Your account is ready. Sign in to continue.';
      this.login.email = state['email'] ?? '';
    }
  }

  submitLogin(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }
    if (this.submitting) return;
    this.errorMessage = '';
    this.successMessage = '';
    this.submitting = true;

    this.api.post<AuthResponse>('/auth/login', this.login).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.submitting = false)
    ).subscribe({
      next: (result) => {
        this.auth.setToken(result.accessToken, {
          userId: result.userId,
          fullName: result.fullName,
          email: result.email,
          role: result.role
        });
        void this.router.navigateByUrl(this.returnUrl ?? '/library');
      },
      error: (error) => {
        this.errorMessage = this.readError(error, 'We could not sign you in. Check your details and try again.');
      }
    });
  }

  submitRegistration(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }
    if (this.submitting || !this.register.role) return;
    this.errorMessage = '';
    this.successMessage = '';
    this.submitting = true;

    this.api.post<unknown>('/auth/register', {
      fullName: this.register.fullName.trim(),
      email: this.register.email.trim(),
      password: this.register.password,
      role: this.register.role,
      membershipPlanId: null
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.submitting = false)
    ).subscribe({
      next: () => {
        void this.router.navigate(['/login'], {
          queryParams: this.authQueryParams,
          state: {
            registrationSuccess: true,
            email: this.register.email.trim()
          }
        });
      },
      error: (error) => {
        this.errorMessage = this.readError(error, 'We could not create your account. Please try again.');
      }
    });
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private get returnUrl(): string | null {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    return url?.startsWith('/') && !url.startsWith('//') && !url.includes('\\') ? url : null;
  }

  get authQueryParams(): { returnUrl: string } | null {
    const returnUrl = this.returnUrl;
    return returnUrl ? { returnUrl } : null;
  }

  get signedInName(): string {
    return this.auth.getUser()?.fullName ?? 'your account';
  }

  private readError(error: { error?: { message?: string }; message?: string }, fallback: string): string {
    return error.error?.message ?? error.message ?? fallback;
  }
}
