import { CommonModule } from '@angular/common';
import { Component, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';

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
  mode: AuthMode = 'login';
  login = { email: '', password: '' };
  register = { fullName: '', email: '', password: '', role: '' as PublicRole | '' };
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
    destroyRef: DestroyRef
  ) {
    this.updateMode();
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd), takeUntilDestroyed(destroyRef))
      .subscribe(() => this.updateMode());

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

    this.api.post<AuthResponse>('/auth/login', this.login).subscribe({
      next: (result) => {
        this.auth.setToken(result.accessToken, {
          userId: result.userId,
          fullName: result.fullName,
          email: result.email,
          role: result.role
        });
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const safeReturnUrl = returnUrl?.startsWith('/') && !returnUrl.startsWith('//') && !returnUrl.includes('\\')
          ? returnUrl
          : '/library';
        this.router.navigateByUrl(safeReturnUrl);
      },
      error: (error) => {
        this.errorMessage = this.readError(error, 'We could not sign you in. Check your details and try again.');
        this.submitting = false;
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
    }).subscribe({
      next: () => {
        this.submitting = false;
        this.router.navigate(['/login'], {
          state: {
            registrationSuccess: true,
            email: this.register.email.trim()
          }
        });
      },
      error: (error) => {
        this.errorMessage = this.readError(error, 'We could not create your account. Please try again.');
        this.submitting = false;
      }
    });
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private updateMode(): void {
    this.mode = this.router.url.startsWith('/register') ? 'register' : 'login';
    this.errorMessage = '';
    this.restoreRegistrationMessage();
  }

  private restoreRegistrationMessage(): void {
    const navigationState = this.router.getCurrentNavigation()?.extras.state ?? window.history.state;
    if (this.mode === 'login' && navigationState?.['registrationSuccess']) {
      this.successMessage = 'Your account is ready. Sign in to continue.';
      this.login.email = navigationState['email'] ?? '';
    } else {
      this.successMessage = '';
    }
  }

  get signedInName(): string {
    return this.auth.getUser()?.fullName ?? 'your account';
  }

  private readError(error: { error?: { message?: string }; message?: string }, fallback: string): string {
    return error.error?.message ?? error.message ?? fallback;
  }
}
