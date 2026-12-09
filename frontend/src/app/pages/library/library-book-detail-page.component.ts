import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { LibraryApiService, LibraryBook } from '../../core/library-api.service';

@Component({
  standalone: true,
  selector: 'app-library-book-detail-page',
  imports: [CommonModule, RouterLink],
  template: `
    <main class="page">
      <nav class="crumbs" aria-label="Breadcrumb"><a routerLink="/library">Library</a><span>/</span><span>Book details</span></nav>
      <a class="back" routerLink="/library">← Back to catalog</a>
      <div *ngIf="loading" class="state" role="status">Loading book details…</div>
      <div *ngIf="error" class="state error" role="alert">{{ error }} <button type="button" (click)="loadBook()">Retry</button></div>
      <article class="detail" *ngIf="!loading && book">
        <div class="cover">
          <img *ngIf="book.coverImageUrl; else fallback" [src]="book.coverImageUrl" [alt]="book.title + ' cover'" />
          <ng-template #fallback><div class="cover-fallback"><small>SCHOLARLINK LIBRARY</small><strong>{{ book.title }}</strong><span>{{ book.author }}</span></div></ng-template>
        </div>
        <section class="info">
          <p class="eyebrow">{{ book.category }}</p>
          <h1>{{ book.title }}</h1>
          <p class="author">by {{ book.author }}</p>
          <span class="badge" [class.available]="book.inventoryCount > 0">{{ book.inventoryCount > 0 ? 'Available to borrow' : 'Currently on loan' }}</span>
          <p class="description">{{ book.description || 'No description is available for this book.' }}</p>
          <dl><div><dt>Physical copies</dt><dd>{{ book.inventoryCount }}</dd></div><div><dt>Digital access</dt><dd>{{ book.digitalAvailable ? 'Available' : 'Not available' }}</dd></div><div><dt>Loan period</dt><dd>14 days</dd></div></dl>
          <div class="notice" *ngIf="book.inventoryCount === 0">A reservation request will be recorded. The current service does not provide queue position or availability notifications.</div>
          <p class="feedback error" *ngIf="actionError" role="alert">{{ actionError }}</p>
          <div class="actions">
            <button type="button" class="primary" [disabled]="submitting || !auth.isLoggedIn()" (click)="confirmOpen = true">{{ book.inventoryCount > 0 ? 'Borrow this book' : 'Reserve a copy' }}</button>
            <a *ngIf="!auth.isLoggedIn()" routerLink="/login">Sign in to borrow</a>
            <a routerLink="/library/borrowings">My Borrowings</a>
          </div>
        </section>
      </article>
      <div class="overlay" *ngIf="confirmOpen && book" (click)="confirmOpen = false">
        <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title" (click)="$event.stopPropagation()">
          <button class="close" type="button" aria-label="Close" (click)="confirmOpen = false">×</button>
          <p class="eyebrow">{{ book.inventoryCount > 0 ? 'BORROW REQUEST' : 'RESERVATION REQUEST' }}</p>
          <h2 id="confirm-title">{{ book.inventoryCount > 0 ? 'Confirm this borrow?' : 'Reserve this book?' }}</h2>
          <p><strong>{{ book.title }}</strong> by {{ book.author }}</p>
          <p *ngIf="book.inventoryCount > 0">The loan period is 14 days from today. Confirming records the loan and updates available inventory.</p>
          <p *ngIf="book.inventoryCount === 0">Confirming records a reservation. The service does not return queue position or send availability notifications.</p>
          <p class="feedback error" *ngIf="actionError" role="alert">{{ actionError }}</p>
          <div class="dialog-actions"><button type="button" class="secondary" [disabled]="submitting" (click)="confirmOpen = false">Cancel</button><button type="button" class="primary" [disabled]="submitting" (click)="submitRequest()">{{ submitting ? 'Submitting…' : 'Confirm' }}</button></div>
        </section>
      </div>
      <div class="toast" *ngIf="successMessage" role="status">{{ successMessage }}</div>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;background:#f8f9fa;color:#191c1d;font-family:Inter,Arial,sans-serif}.page{max-width:1120px;margin:auto;padding:32px 24px 60px}.crumbs,.back{display:flex;align-items:center;gap:10px;color:#626c7d;font-size:13px}.crumbs a,.back{color:#003fb1;text-decoration:none}.back{margin:28px 0}.detail{display:grid;grid-template-columns:minmax(260px,380px) minmax(0,1fr);gap:54px;align-items:start;padding:34px;background:#fff;border:1px solid #e0e4eb;border-radius:16px}.cover{height:470px;overflow:hidden;border-radius:10px;background:#eef2f8;box-shadow:0 12px 30px #172b4d1c}.cover img{width:100%;height:100%;object-fit:cover}.cover-fallback{display:flex;height:100%;flex-direction:column;justify-content:space-between;padding:28px;color:white;background:linear-gradient(145deg,#003f77,#13263c)}.cover-fallback small{letter-spacing:2px}.cover-fallback strong{font-family:Georgia,serif;font-size:34px}.cover-fallback span{opacity:.8}.eyebrow{margin:4px 0 12px;color:#003fb1;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase}.info h1{margin:0;color:#17233b;font-family:Georgia,serif;font-size:clamp(32px,4vw,48px);line-height:1.1}.author{margin:12px 0 18px;color:#697386}.badge{display:inline-flex;padding:7px 11px;border-radius:20px;color:#8b5200;background:#fff2d2;font-size:12px;font-weight:700}.badge.available{color:#08723b;background:#e2f6e9}.description{margin:28px 0;color:#4b5565;line-height:1.7}.info dl{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0;padding:18px 0;border-top:1px solid #e8ebf0;border-bottom:1px solid #e8ebf0}.info dl div{display:grid;gap:7px}.info dt{color:#727b89;font-size:11px}.info dd{margin:0;color:#25314a;font-size:14px;font-weight:700}.notice{margin:18px 0;padding:13px 15px;border-radius:8px;color:#715000;background:#fff5d9;font-size:13px;line-height:1.5}.actions,.dialog-actions{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:24px}.actions a{color:#003fb1;font-size:13px}.primary,.secondary{min-height:46px;padding:0 20px;border:1px solid #003fb1;border-radius:8px;font:600 14px Inter,Arial,sans-serif;cursor:pointer}.primary{color:#fff;background:#003fb1}.primary:disabled{opacity:.6;cursor:wait}.secondary{color:#27334b;background:#fff;border-color:#cbd2df}.state{margin:30px 0;padding:28px;background:#fff;border-radius:10px}.error{color:#9f1c1c}.state button{margin-left:10px}.overlay{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:20px;background:#14203975}.dialog{position:relative;width:min(100%,480px);padding:30px;border-radius:14px;background:#fff;box-shadow:0 20px 60px #10182840}.dialog h2{margin:0 0 16px;color:#17233b;font-family:Georgia,serif}.dialog p{color:#596477;line-height:1.6}.dialog .eyebrow{color:#003fb1}.dialog-actions{justify-content:flex-end}.close{position:absolute;top:12px;right:15px;border:0;background:none;color:#687385;font-size:25px;cursor:pointer}.toast{position:fixed;right:20px;bottom:20px;padding:14px 18px;border-radius:8px;color:#fff;background:#08723b;box-shadow:0 8px 25px #10182830}@media(max-width:700px){.page{padding:22px 15px 40px}.detail{grid-template-columns:1fr;gap:24px;padding:18px}.cover{height:min(100vw,400px)}.info dl{grid-template-columns:1fr 1fr}.info h1{font-size:34px}}
  `]
})
export class LibraryBookDetailPageComponent implements OnInit {
  book: LibraryBook | null = null;
  loading = true;
  error = '';
  actionError = '';
  successMessage = '';
  submitting = false;
  confirmOpen = false;

  constructor(private readonly route: ActivatedRoute, private readonly router: Router, readonly auth: AuthService, private readonly libraryApi: LibraryApiService) {}

  ngOnInit(): void { this.loadBook(); }

  loadBook(): void {
    const bookId = this.route.snapshot.paramMap.get('bookId');
    this.loading = true;
    this.error = '';
    this.libraryApi.getBooks().subscribe({
      next: (books) => {
        this.book = books.find((book) => book.id === bookId) ?? null;
        this.loading = false;
        if (!this.book) this.error = 'This book could not be found in the catalog.';
      },
      error: () => { this.loading = false; this.error = 'Unable to load book details.'; }
    });
  }

  submitRequest(): void {
    const user = this.auth.getUser();
    if (!user || !this.book) { this.actionError = 'Please sign in again before continuing.'; return; }
    this.submitting = true;
    this.actionError = '';
    this.libraryApi.borrowBook({ userId: user.userId, bookId: this.book.id, reservationOnly: this.book.inventoryCount <= 0 }).subscribe({
      next: (response) => {
        this.submitting = false;
        this.confirmOpen = false;
        this.successMessage = response.message || 'Your request was recorded.';
        setTimeout(() => this.router.navigate(['/library/borrowings']), 700);
      },
      error: (error) => {
        this.submitting = false;
        this.actionError = error.error?.detail ?? error.error?.message ?? 'Unable to complete this request. Please try again.';
      }
    });
  }
}
