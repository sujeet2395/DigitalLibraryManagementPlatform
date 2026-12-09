import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { BorrowRecord, LibraryApiService, LibraryBook } from '../../core/library-api.service';

type BorrowingTab = 'all' | 'BORROWED' | 'RESERVED' | 'RETURNED';

@Component({
  standalone: true,
  selector: 'app-library-borrowings-page',
  imports: [CommonModule, RouterLink],
  template: `
    <main class="page">
      <header class="heading"><div><p class="eyebrow">YOUR LIBRARY</p><h1>My Borrowings</h1><p>Track active loans, reservations, and returned books.</p></div><a routerLink="/library">Browse catalog</a></header>
      <div class="notice" *ngIf="!auth.isLoggedIn()">Sign in to view your borrowing history. <a routerLink="/login">Sign in</a></div>
      <div class="feedback error" *ngIf="errorMessage" role="alert">{{ errorMessage }} <button type="button" (click)="load()">Retry</button></div>
      <div *ngIf="loading" class="loading" role="status">Loading your borrowing history…</div>
      <ng-container *ngIf="!loading && auth.isLoggedIn() && !errorMessage">
        <nav class="tabs" aria-label="Filter borrowing records">
          <button *ngFor="let tab of tabs" type="button" [class.active]="selectedTab === tab.value" (click)="selectedTab = tab.value">{{ tab.label }} <span>{{ count(tab.value) }}</span></button>
        </nav>
        <div class="empty" *ngIf="visibleRecords.length === 0"><div class="empty-icon">▤</div><h2>{{ records.length ? 'No records in this view' : 'No borrowing records yet' }}</h2><p>{{ records.length ? 'Choose another status to see more records.' : 'Books you borrow or reserve will appear here.' }}</p><a routerLink="/library">Explore the catalog</a></div>
        <section class="record-list" *ngIf="visibleRecords.length">
          <article class="record" *ngFor="let record of visibleRecords">
            <div class="cover"><img *ngIf="bookFor(record)?.coverImageUrl; else fallback" [src]="bookFor(record)?.coverImageUrl" [alt]="titleFor(record) + ' cover'" /><ng-template #fallback><span>{{ titleFor(record).slice(0, 1) }}</span></ng-template></div>
            <div class="record-info"><p class="category">{{ bookFor(record)?.category || 'Library record' }}</p><h2>{{ titleFor(record) }}</h2><p class="author">{{ bookFor(record)?.author || 'Book details are no longer in the catalog.' }}</p><div class="dates"><span>Requested {{ record.borrowedAt | date:'mediumDate' }}</span><span *ngIf="record.status === 'BORROWED'">Due {{ record.dueAt | date:'mediumDate' }}</span><span *ngIf="record.status === 'RETURNED' && record.returnedAt">Returned {{ record.returnedAt | date:'mediumDate' }}</span></div></div>
            <div class="record-action"><span class="status" [ngClass]="record.status.toLowerCase()">{{ statusLabel(record.status) }}</span><button *ngIf="record.status === 'BORROWED'" class="return" type="button" (click)="selectedRecord = record">Return book</button><span *ngIf="record.status === 'RESERVED'" class="hint">Reservation recorded</span></div>
          </article>
        </section>
      </ng-container>
      <div class="overlay" *ngIf="selectedRecord" (click)="selectedRecord = null">
        <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="return-title" (click)="$event.stopPropagation()">
          <button class="close" type="button" aria-label="Close" (click)="selectedRecord = null">×</button><p class="eyebrow">RETURN BOOK</p><h2 id="return-title">Return {{ titleFor(selectedRecord) }}?</h2><p>Confirming will immediately mark this borrowing as returned and restore the book to available inventory.</p><p *ngIf="returnError" class="error" role="alert">{{ returnError }}</p><div class="dialog-actions"><button class="secondary" type="button" [disabled]="returning" (click)="selectedRecord = null">Cancel</button><button class="primary" type="button" [disabled]="returning" (click)="returnBook()">{{ returning ? 'Returning…' : 'Confirm return' }}</button></div>
        </section>
      </div>
      <div class="toast" *ngIf="successMessage" role="status">{{ successMessage }}</div>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;background:#f8f9fa;color:#191c1d;font-family:Inter,Arial,sans-serif}.page{max-width:1120px;margin:auto;padding:42px 24px 60px}.heading{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:30px}.eyebrow{margin:0 0 8px;color:#003fb1;font-size:11px;font-weight:700;letter-spacing:1.4px}.heading h1{margin:0;color:#17233b;font-family:Georgia,serif;font-size:clamp(32px,4vw,44px)}.heading p:not(.eyebrow){color:#687386}.heading>a,.empty>a{color:#003fb1;font-size:13px;font-weight:600}.tabs{display:flex;gap:7px;margin-bottom:18px;padding-bottom:12px;border-bottom:1px solid #e1e5ec}.tabs button{padding:10px 14px;border:1px solid transparent;border-radius:8px;color:#596477;background:transparent;font:600 13px Inter,Arial,sans-serif;cursor:pointer}.tabs button.active{border-color:#d5e1fa;color:#003fb1;background:#edf3ff}.tabs span{margin-left:5px;color:#778196}.record-list{display:grid;gap:12px}.record{display:grid;grid-template-columns:88px minmax(0,1fr) auto;align-items:center;gap:20px;padding:16px;background:#fff;border:1px solid #e0e4eb;border-radius:12px}.cover{display:grid;width:88px;height:116px;overflow:hidden;place-items:center;border-radius:6px;background:#edf1f7}.cover img{width:100%;height:100%;object-fit:cover}.cover span{color:#003f77;font-family:Georgia,serif;font-size:38px}.category{margin:0 0 6px;color:#003fb1;font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase}.record-info h2{margin:0;color:#202d44;font-family:Georgia,serif;font-size:20px}.author{margin:6px 0 14px;color:#687386;font-size:13px}.dates{display:flex;flex-wrap:wrap;gap:16px;color:#697386;font-size:12px}.record-action{display:grid;justify-items:end;gap:12px}.status{padding:7px 10px;border-radius:18px;font-size:11px;font-weight:700}.status.borrowed{color:#075f35;background:#e2f6e9}.status.reserved{color:#795300;background:#fff2d2}.status.returned{color:#4d5970;background:#edf0f4}.return,.primary,.secondary{min-height:40px;padding:0 14px;border:1px solid #003fb1;border-radius:7px;font:600 12px Inter,Arial,sans-serif;cursor:pointer}.return,.primary{color:#fff;background:#003fb1}.return:hover,.primary:hover{background:#1a56db}.return:disabled,.primary:disabled{opacity:.6;cursor:wait}.hint{color:#697386;font-size:11px}.empty,.loading{display:grid;min-height:280px;place-content:center;justify-items:center;padding:24px;text-align:center;background:#fff;border:1px dashed #ccd3df;border-radius:12px}.empty-icon{display:grid;width:44px;height:44px;place-items:center;border-radius:50%;color:#003fb1;background:#edf3ff;font-size:22px}.empty h2{margin:14px 0 4px;color:#202d44;font-family:Georgia,serif}.empty p{margin:0 0 18px;color:#697386}.notice,.feedback{margin-bottom:18px;padding:14px 16px;border-radius:8px;background:#edf3ff;color:#344665}.notice a{margin-left:8px;color:#003fb1}.feedback.error,.error{color:#991b1b;background:#fff0f0}.feedback button{margin-left:10px}.overlay{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:20px;background:#14203975}.dialog{position:relative;width:min(100%,470px);padding:30px;border-radius:14px;background:#fff;box-shadow:0 20px 60px #10182840}.dialog h2{margin:0 0 12px;color:#17233b;font-family:Georgia,serif}.dialog p{color:#596477;line-height:1.6}.dialog p.error{padding:10px;border-radius:6px}.close{position:absolute;top:12px;right:15px;border:0;background:none;color:#687385;font-size:25px;cursor:pointer}.dialog-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:22px}.secondary{color:#27334b;background:white;border-color:#cbd2df}.toast{position:fixed;right:20px;bottom:20px;z-index:30;max-width:min(380px,calc(100vw - 32px));padding:14px 18px;border-radius:8px;color:#fff;background:#08723b;box-shadow:0 8px 25px #10182830}@media(max-width:640px){.page{padding:26px 14px}.heading{align-items:flex-start;flex-direction:column}.tabs{overflow:auto}.tabs button{white-space:nowrap}.record{grid-template-columns:64px minmax(0,1fr);gap:12px;padding:12px}.cover{width:64px;height:88px}.record-info h2{font-size:16px}.record-action{grid-column:2;display:flex;justify-content:space-between;align-items:center}.dates{gap:6px 12px}}
  `]
})
export class LibraryBorrowingsPageComponent implements OnInit {
  records: BorrowRecord[] = [];
  books: LibraryBook[] = [];
  loading = true;
  errorMessage = '';
  returnError = '';
  successMessage = '';
  returning = false;
  selectedRecord: BorrowRecord | null = null;
  selectedTab: BorrowingTab = 'all';
  readonly tabs: { label: string; value: BorrowingTab }[] = [
    { label: 'All', value: 'all' }, { label: 'Borrowed', value: 'BORROWED' }, { label: 'Reserved', value: 'RESERVED' }, { label: 'Returned', value: 'RETURNED' }
  ];

  constructor(readonly auth: AuthService, private readonly libraryApi: LibraryApiService) {}

  ngOnInit(): void { this.load(); }

  get visibleRecords(): BorrowRecord[] {
    return this.records.filter((record) => this.selectedTab === 'all' || record.status === this.selectedTab);
  }

  load(): void {
    const user = this.auth.getUser();
    if (!user) { this.loading = false; return; }
    this.loading = true;
    this.errorMessage = '';
    this.libraryApi.getBorrowings(user.userId).subscribe({
      next: (records) => {
        this.records = [...records].sort((a, b) => b.borrowedAt.localeCompare(a.borrowedAt));
        this.loading = false;
      },
      error: () => { this.loading = false; this.errorMessage = 'Unable to load your borrowing history.'; }
    });
    this.libraryApi.getBooks().subscribe({ next: (books) => this.books = books, error: () => this.books = [] });
  }

  count(tab: BorrowingTab): number { return tab === 'all' ? this.records.length : this.records.filter((record) => record.status === tab).length; }
  bookFor(record: BorrowRecord): LibraryBook | undefined { return this.books.find((book) => book.id === record.bookId); }
  titleFor(record: BorrowRecord | null): string { return record ? this.bookFor(record)?.title ?? `Book record ${record.bookId.slice(0, 8)}` : ''; }
  statusLabel(status: string): string { return status === 'BORROWED' ? 'Borrowed' : status === 'RESERVED' ? 'Reserved' : 'Returned'; }

  returnBook(): void {
    if (!this.selectedRecord) return;
    this.returning = true;
    this.returnError = '';
    this.libraryApi.returnBook(this.selectedRecord.id).subscribe({
      next: (response) => {
        this.returning = false;
        this.selectedRecord = null;
        this.successMessage = response.message || 'Book returned successfully.';
        this.load();
        setTimeout(() => this.successMessage = '', 4500);
      },
      error: (error) => {
        this.returning = false;
        this.returnError = error.error?.detail ?? error.error?.message ?? 'Unable to return this book. Please try again.';
      }
    });
  }
}
