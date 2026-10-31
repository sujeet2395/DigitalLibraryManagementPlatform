import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { LibraryApiService, LibraryBook } from '../../core/library-api.service';

type AvailabilityFilter = 'all' | 'available' | 'loan' | 'digital';

@Component({
  standalone: true,
  selector: 'app-library-page',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="library-shell">
      <aside class="library-sidebar" aria-label="Library navigation">
        <div class="repository-brand"><strong>Main Repository</strong><span>Global Archives</span></div>
        <nav class="library-nav">
          <a class="active" routerLink="/library"><span>▣</span> Catalog</a>
          <a href="#catalog"><span>▱</span> My Archives</a><a href="#catalog"><span>▯</span> Collections</a>
          <a href="#catalog"><span>◷</span> Lending History</a><a href="#catalog"><span>⚙</span> Settings</a>
        </nav>
        <button class="request-access" type="button">Request Access</button>
      </aside>

      <div class="library-main">
        <header class="catalog-header">
          <strong>Athenaeum Digital</strong>
          <label class="archive-search"><span aria-hidden="true">⌕</span><input [(ngModel)]="searchTerm" (ngModelChange)="resetPage()" placeholder="Search archives..." aria-label="Search archives" /></label>
          <span class="header-icon" aria-label="Notifications">♧</span><span class="header-icon" aria-label="Profile">◉</span>
        </header>

        <main class="catalog-layout" id="catalog">
          <aside class="filter-panel" aria-label="Catalog filters">
            <div class="filter-heading"><h2>Filters</h2><button type="button" (click)="clearFilters()">Clear all</button></div>
            <fieldset><legend>Category</legend>
              <label *ngFor="let category of categories" class="filter-option"><input type="checkbox" [checked]="selectedCategories.has(category)" (change)="toggleCategory(category)" /><span>{{ category }}</span></label>
            </fieldset>
            <fieldset><legend>Availability</legend>
              <label class="filter-option"><input type="radio" name="availability" value="all" [(ngModel)]="availability" (change)="resetPage()" /><span>All formats</span></label>
              <label class="filter-option"><input type="radio" name="availability" value="available" [(ngModel)]="availability" (change)="resetPage()" /><span>Available Now</span></label>
              <label class="filter-option"><input type="radio" name="availability" value="loan" [(ngModel)]="availability" (change)="resetPage()" /><span>On Loan</span></label>
              <label class="filter-option"><input type="radio" name="availability" value="digital" [(ngModel)]="availability" (change)="resetPage()" /><span>Digital Only</span></label>
            </fieldset>
            <fieldset><legend>Author</legend><input [(ngModel)]="authorTerm" (ngModelChange)="resetPage()" placeholder="Search authors..." aria-label="Search authors" /></fieldset>
          </aside>

          <section class="catalog-content" aria-live="polite">
            <div class="catalog-title-row"><div><p class="eyebrow">Global Archives</p><h1>Library Catalog</h1></div><p>Showing {{ filteredBooks.length }} {{ filteredBooks.length === 1 ? 'volume' : 'volumes' }}</p></div>
            <div class="catalog-notice" *ngIf="!auth.isLoggedIn()">Sign in to borrow, reserve, or access digital books.</div>
            <div class="feedback error" *ngIf="errorMessage">{{ errorMessage }} <button type="button" (click)="loadBooks()">Retry</button></div>
            <div class="book-grid" *ngIf="loading"><div class="book-card skeleton" *ngFor="let item of skeletons"></div></div>
            <div class="empty-state" *ngIf="!loading && !errorMessage && filteredBooks.length === 0"><h2>No books found</h2><p>Try clearing a filter or searching for another author or title.</p><button type="button" (click)="clearFilters()">Clear filters</button></div>
            <div class="book-grid" *ngIf="!loading && !errorMessage && pagedBooks.length">
              <article class="book-card" *ngFor="let book of pagedBooks">
                <div class="cover-wrap">
                  <img *ngIf="book.coverImageUrl; else coverFallback" [src]="book.coverImageUrl" [alt]="book.title + ' cover'" />
                  <ng-template #coverFallback><div class="cover-fallback">{{ book.title.slice(0, 1) }}</div></ng-template>
                  <span class="availability" [ngClass]="availabilityClass(book)">{{ availabilityLabel(book) }}</span>
                </div>
                <div class="book-details"><p class="book-category">{{ book.category }}</p><h2 [title]="book.title">{{ book.title }}</h2><p class="book-author">{{ book.author }}</p><p class="book-description">{{ book.description }}</p>
                  <button type="button" [disabled]="isBorrowing || !auth.isLoggedIn()" (click)="borrow(book)">{{ actionLabel(book) }}</button>
                </div>
              </article>
            </div>
            <nav class="pagination" *ngIf="filteredBooks.length > pageSize" aria-label="Catalog pages"><button type="button" [disabled]="page === 1" (click)="page = page - 1">‹</button><button type="button" class="page-current">{{ page }}</button><button type="button" [disabled]="page >= totalPages" (click)="page = page + 1">›</button></nav>
          </section>
        </main>
      </div>
    </div>
    <div class="toast" *ngIf="successMessage" role="status">{{ successMessage }}</div>
  `,
  styles: [`
    :host { display:block; margin:-1rem calc((100vw - min(1120px, 92vw)) / 2) -2.5rem; color:#17191e; font-family:Inter,'Space Grotesk',sans-serif; } .library-shell{min-height:100vh;display:flex;background:#f8f9fb}.library-sidebar{width:20rem;flex:0 0 20rem;min-height:100vh;display:flex;flex-direction:column;padding:1.7rem 1.25rem 1.25rem;background:#fbfcff;border-right:1px solid #e0e5ef}.repository-brand{padding:0 .65rem;display:grid;gap:.35rem}.repository-brand strong{color:#1048c4;font-size:1.35rem}.repository-brand span{color:#5f6878;font-size:.9rem}.library-nav{display:grid;gap:.7rem;margin-top:2.6rem}.library-nav a{display:flex;align-items:center;gap:1rem;padding:1rem 1.25rem;border-radius:.7rem;color:#344054;text-decoration:none;font-weight:600}.library-nav a span{font-size:1.45rem}.library-nav .active{color:#0647d9;background:#edf4ff}.request-access{margin-top:auto;width:100%;padding:1rem;background:#1048c4;border-radius:.55rem;font-size:1rem}.library-main{min-width:0;flex:1}.catalog-header{height:5rem;display:flex;align-items:center;gap:1.8rem;padding:0 2rem;background:#fff;border-bottom:1px solid #e1e4e9}.catalog-header strong{font-size:1.45rem}.archive-search{display:flex;align-items:center;gap:.7rem;width:min(20rem,40vw);margin-left:auto;padding:.1rem 1rem;background:#f2f3f5;border-radius:2rem;color:#667085}.archive-search input{border:0;background:transparent;outline:0}.header-icon{font-size:1.55rem;color:#344054}.catalog-layout{display:flex;gap:2rem;padding:2.2rem 2rem 3rem}.filter-panel{width:20rem;flex:0 0 20rem}.filter-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:2rem}.filter-heading h2{font-family:inherit;font-size:1.7rem}.filter-heading button{padding:0;color:#0647d9;background:transparent}.filter-panel fieldset{display:grid;gap:.8rem;margin:0;padding:0 0 1.7rem;border:0;border-bottom:1px solid #bdc8dd}.filter-panel fieldset+fieldset{padding-top:2rem}.filter-panel legend{margin-bottom:1.1rem;color:#344054;font-size:.78rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.filter-option{display:flex;align-items:center;gap:.9rem;font-size:1rem}.filter-option input{width:1.5rem;height:1.5rem;accent-color:#1048c4}.filter-panel input:not([type='checkbox']):not([type='radio']){padding:.8rem 1rem;border:1px solid #b6c1d8;border-radius:.55rem}.catalog-content{min-width:0;flex:1}.catalog-title-row{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;margin-bottom:2.4rem}.catalog-title-row h1{font-family:inherit;font-size:clamp(2rem,3.4vw,3.05rem)}.catalog-title-row p{margin:0;color:#344054}.eyebrow{display:none}.catalog-notice,.feedback,.empty-state{margin-bottom:1.25rem;padding:1rem 1.2rem;border-radius:.7rem}.catalog-notice{background:#edf4ff;color:#194185}.feedback.error{background:#fff0f0;color:#a31616}.feedback button{margin-left:.7rem;padding:.35rem .7rem}.empty-state{text-align:center;background:#fff;border:1px solid #e1e4e9}.empty-state h2{font-family:inherit}.empty-state button{margin-top:.75rem}.book-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2rem}.book-card{overflow:hidden;display:flex;flex-direction:column;min-height:29rem;background:#fff;border:1px solid #dfe3ea;border-radius:.8rem;box-shadow:0 1px 2px rgba(16,24,40,.08);transition:transform .2s,box-shadow .2s}.book-card:hover{transform:translateY(-4px);box-shadow:0 8px 20px rgba(16,24,40,.12)}.cover-wrap{position:relative;height:16rem;background:#1b2a37}.cover-wrap img,.cover-fallback{width:100%;height:100%;object-fit:cover}.cover-fallback{display:grid;place-items:center;background:linear-gradient(145deg,#063e73,#18212e);color:#fff;font-size:4.5rem;font-weight:700}.availability{position:absolute;top:1rem;right:.85rem;padding:.35rem .65rem;border-radius:2rem;font-size:.68rem;font-weight:800;text-transform:uppercase}.availability.available{color:#08723b;background:#dff8e7}.availability.loan{color:#a14500;background:#fff0c8}.availability.digital{color:#0647d9;background:#e6eeff}.book-details{display:flex;flex:1;flex-direction:column;padding:1.15rem}.book-category{margin:0 0 .55rem;color:#0647d9;font-size:.7rem;font-weight:800;text-transform:uppercase}.book-details h2{overflow:hidden;margin:0;font-family:inherit;font-size:1.25rem;text-overflow:ellipsis;white-space:nowrap}.book-author{min-height:2.8rem;margin:.6rem 0;color:#475467}.book-description{display:-webkit-box;overflow:hidden;margin:0 0 1rem;color:#667085;font-size:.86rem;-webkit-box-orient:vertical;-webkit-line-clamp:2}.book-details button{margin-top:auto;width:100%;background:#1048c4}.book-details button:disabled{cursor:not-allowed;opacity:.55;transform:none}.skeleton{min-height:29rem;background:linear-gradient(90deg,#eceff3 25%,#f8f9fb 37%,#eceff3 63%);background-size:400% 100%;animation:shimmer 1.3s infinite}.pagination{display:flex;justify-content:center;gap:.65rem;margin-top:3rem}.pagination button{min-width:2.8rem;padding:.65rem;color:#172b4d;background:#fff;border:1px solid #bcc6d8}.pagination .page-current{color:#fff;background:#1048c4;border-color:#1048c4}.pagination button:disabled{opacity:.45;cursor:not-allowed}.toast{position:fixed;right:1.5rem;bottom:1.5rem;z-index:20;max-width:24rem;padding:1rem 1.2rem;color:#fff;background:#08723b;border-radius:.65rem;box-shadow:0 8px 22px rgba(0,0,0,.2)}@keyframes shimmer{to{background-position:-400% 0}}@media(max-width:1280px){.book-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:980px){:host{margin:-1rem 0 -2.5rem}.library-sidebar{width:4.7rem;flex-basis:4.7rem;padding:1.3rem .7rem}.repository-brand{padding:0}.repository-brand strong{font-size:0}.repository-brand strong::before{content:'AR';font-size:1rem}.repository-brand span,.library-nav a:not(.active){font-size:0}.library-nav a{justify-content:center;padding:.8rem}.library-nav a span{font-size:1.35rem}.request-access{font-size:0}.request-access::after{content:'+';font-size:1.4rem}.filter-panel{width:14rem;flex-basis:14rem}.book-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:700px){.library-shell{display:block}.library-sidebar{display:none}.catalog-header{height:auto;min-height:4.25rem;gap:.75rem;padding:.8rem 1rem}.catalog-header strong{font-size:1.1rem}.archive-search{width:auto;flex:1}.header-icon{display:none}.catalog-layout{display:block;padding:1.3rem 1rem 2rem}.filter-panel{width:100%}.filter-panel fieldset{padding-bottom:1rem}.filter-panel fieldset+fieldset{padding-top:1rem}.catalog-title-row{margin:1.6rem 0;align-items:flex-start;flex-direction:column}.book-grid{gap:1rem}.cover-wrap{height:13rem}.book-card{min-height:26rem}}@media(max-width:430px){.book-grid{grid-template-columns:1fr}.cover-wrap{height:16rem}}
  `]
})
export class LibraryPageComponent implements OnInit {
  books: LibraryBook[] = [];
  loading = true;
  errorMessage = '';
  successMessage = '';
  isBorrowing = false;
  searchTerm = '';
  authorTerm = '';
  availability: AvailabilityFilter = 'all';
  selectedCategories = new Set<string>();
  page = 1;
  readonly pageSize = 8;
  readonly skeletons = Array.from({ length: 4 });

  constructor(readonly auth: AuthService, private readonly libraryApi: LibraryApiService) {}
  ngOnInit(): void { this.loadBooks(); }
  get categories(): string[] { return [...new Set(this.books.map((book) => book.category))].sort(); }
  get filteredBooks(): LibraryBook[] {
    const search = this.searchTerm.trim().toLowerCase(); const author = this.authorTerm.trim().toLowerCase();
    return this.books.filter((book) => {
      const searchMatch = !search || [book.title, book.author, book.category, book.description].some((value) => value.toLowerCase().includes(search));
      const authorMatch = !author || book.author.toLowerCase().includes(author);
      const categoryMatch = !this.selectedCategories.size || this.selectedCategories.has(book.category);
      const availabilityMatch = this.availability === 'all' || (this.availability === 'available' && book.inventoryCount > 0) || (this.availability === 'loan' && book.inventoryCount === 0 && !book.digitalAvailable) || (this.availability === 'digital' && book.digitalAvailable);
      return searchMatch && authorMatch && categoryMatch && availabilityMatch;
    });
  }
  get totalPages(): number { return Math.max(1, Math.ceil(this.filteredBooks.length / this.pageSize)); }
  get pagedBooks(): LibraryBook[] { const start = (this.page - 1) * this.pageSize; return this.filteredBooks.slice(start, start + this.pageSize); }
  loadBooks(): void { this.loading = true; this.errorMessage = ''; this.libraryApi.getBooks().subscribe({ next: (books) => { this.books = books; this.loading = false; this.resetPage(); }, error: () => { this.loading = false; this.errorMessage = 'Unable to load the library catalog.'; } }); }
  toggleCategory(category: string): void { this.selectedCategories.has(category) ? this.selectedCategories.delete(category) : this.selectedCategories.add(category); this.resetPage(); }
  clearFilters(): void { this.searchTerm = ''; this.authorTerm = ''; this.availability = 'all'; this.selectedCategories.clear(); this.resetPage(); }
  resetPage(): void { this.page = 1; }
  availabilityLabel(book: LibraryBook): string { return book.inventoryCount > 0 ? 'Available' : book.digitalAvailable ? 'Digital only' : 'On loan'; }
  availabilityClass(book: LibraryBook): string { return book.inventoryCount > 0 ? 'available' : book.digitalAvailable ? 'digital' : 'loan'; }
  actionLabel(book: LibraryBook): string { if (!this.auth.isLoggedIn()) return 'Sign in to borrow'; return book.inventoryCount > 0 ? 'Borrow book' : 'Reserve copy'; }
  borrow(book: LibraryBook): void {
    const user = this.auth.getUser(); if (!user) { this.errorMessage = 'Please sign in again before borrowing a book.'; return; }
    this.isBorrowing = true; this.successMessage = ''; this.errorMessage = '';
    this.libraryApi.borrowBook({ userId: user.userId, bookId: book.id, reservationOnly: book.inventoryCount === 0 }).subscribe({
      next: (response) => { this.successMessage = response.message; this.isBorrowing = false; this.loadBooks(); setTimeout(() => (this.successMessage = ''), 4000); },
      error: (error) => { this.isBorrowing = false; this.errorMessage = error.error?.message ?? 'Unable to complete the borrowing request.'; }
    });
  }
}
