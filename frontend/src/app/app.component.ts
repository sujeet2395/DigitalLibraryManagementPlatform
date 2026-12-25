import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="site-header" *ngIf="!isLibraryRoute && !isAuthRoute && !isBookSharingRoute">
      <div class="container bar">
        <div>
          <h1>Digital Library Marketplace</h1>
          <p class="small">Enterprise Spring Boot 4 + Angular + PostgreSQL</p>
        </div>
        <nav>
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>
          <a routerLink="/login" routerLinkActive="active">Sign in</a>
          <a routerLink="/library" routerLinkActive="active">Library</a>
          <a routerLink="/book-sharing" routerLinkActive="active">Book Sharing</a>
          <a routerLink="/marketplace" routerLinkActive="active">Marketplace</a>
          <a routerLink="/events" routerLinkActive="active">Events</a>
          <a routerLink="/forum" routerLinkActive="active">Forum</a>
          <a routerLink="/analytics" routerLinkActive="active">Analytics</a>
          <a routerLink="/admin" routerLinkActive="active">Admin</a>
        </nav>
      </div>
    </header>

    <main [class]="pageFrameClass">
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [
    `
      .site-header {
        backdrop-filter: blur(12px);
        background: rgba(253, 250, 245, 0.6);
        border-bottom: 1px solid rgba(30, 41, 51, 0.1);
        position: sticky;
        top: 0;
        z-index: 10;
      }

      .bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        padding: 0.8rem 0;
      }

      nav {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
      }

      nav a {
        text-decoration: none;
        color: var(--text);
        border: 1px solid transparent;
        border-radius: 0.7rem;
        padding: 0.3rem 0.6rem;
      }

      nav a.active {
        border-color: var(--border);
        background: #fff;
      }

      .main-content {
        padding: 1rem 0 2.5rem;
      }

      .library-page-frame {
        padding: 0;
      }

      .auth-page-frame {
        width: 100%;
        max-width: none;
        margin: 0;
        padding: 0;
      }

      .sharing-page-frame {
        min-height: 100vh;
        background: #f8f9fa;
        padding: clamp(0rem, 2vw, 1rem);
      }

      @media (max-width: 900px) {
        .bar {
          flex-direction: column;
          align-items: flex-start;
        }
      }
    `
  ]
})
export class AppComponent {
  constructor(private readonly router: Router) {}

  get isLibraryRoute(): boolean {
    return this.router.url.startsWith('/library');
  }

  get isAuthRoute(): boolean {
    return this.router.url.startsWith('/auth') || this.router.url.startsWith('/login') || this.router.url.startsWith('/register');
  }

  get isBookSharingRoute(): boolean {
    return this.router.url.startsWith('/book-sharing');
  }

  get pageFrameClass(): string {
    if (this.isLibraryRoute) return 'library-page-frame';
    if (this.isAuthRoute) return 'auth-page-frame';
    if (this.isBookSharingRoute) return 'sharing-page-frame';
    return 'container main-content';
  }
}

