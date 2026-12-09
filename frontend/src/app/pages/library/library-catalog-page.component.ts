import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { LibraryApiService, LibraryBook } from '../../core/library-api.service';

type AvailabilityFilter = 'all' | 'available' | 'loan' | 'digital';

@Component({
  standalone: true,
  selector: 'app-library-catalog-page',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './library-catalog-page.component.html',
  styleUrls: ['./library-catalog-page.component.css']
})
export class LibraryCatalogPageComponent implements OnInit {
  books: LibraryBook[] = [];
  loading = true;
  errorMessage = '';
  navigationExpanded = false;
  filtersExpanded = false;
  searchTerm = '';
  authorTerm = '';
  availability: AvailabilityFilter = 'all';
  selectedCategories = new Set<string>();
  failedCoverIds = new Set<string>();
  page = 1;
  readonly pageSize = 12;
  readonly skeletons = Array.from({ length: 6 });

  constructor(
    readonly auth: AuthService,
    private readonly libraryApi: LibraryApiService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.loadBooks();
  }

  get categories(): string[] {
    return [...new Set(this.books.map((book) => book.category))].sort();
  }

  get filteredBooks(): LibraryBook[] {
    const search = this.searchTerm.trim().toLowerCase();
    const author = this.authorTerm.trim().toLowerCase();
    return this.books.filter((book) => {
      const searchMatch = !search || [book.title, book.author, book.category, book.description]
        .some((value) => value.toLowerCase().includes(search));
      const authorMatch = !author || book.author.toLowerCase().includes(author);
      const categoryMatch = !this.selectedCategories.size || this.selectedCategories.has(book.category);
      const availabilityMatch = this.availability === 'all'
        || (this.availability === 'available' && book.inventoryCount > 0)
        || (this.availability === 'loan' && book.inventoryCount === 0 && !book.digitalAvailable)
        || (this.availability === 'digital' && book.digitalAvailable);
      return searchMatch && authorMatch && categoryMatch && availabilityMatch;
    });
  }

  get activeFilterCount(): number {
    return this.selectedCategories.size + (this.availability !== 'all' ? 1 : 0) + (this.authorTerm.trim() ? 1 : 0);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredBooks.length / this.pageSize));
  }

  get pagedBooks(): LibraryBook[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredBooks.slice(start, start + this.pageSize);
  }

  get userInitials(): string {
    const name = this.auth.getUser()?.fullName ?? '';
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'SL';
  }

  loadBooks(): void {
    this.loading = true;
    this.errorMessage = '';
    this.libraryApi.getBooks().subscribe({
      next: (books) => {
        this.books = books;
        this.failedCoverIds.clear();
        this.loading = false;
        this.resetPage();
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Unable to load the library catalog.';
      }
    });
  }

  toggleCategory(category: string): void {
    if (this.selectedCategories.has(category)) this.selectedCategories.delete(category);
    else this.selectedCategories.add(category);
    this.resetPage();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.authorTerm = '';
    this.availability = 'all';
    this.selectedCategories.clear();
    this.resetPage();
  }

  resetPage(): void {
    this.page = 1;
  }

  markCoverFailed(bookId: string): void {
    this.failedCoverIds.add(bookId);
  }

  availabilityLabel(book: LibraryBook): string {
    return book.inventoryCount > 0 ? 'Available' : book.digitalAvailable ? 'Digital access' : 'On loan';
  }

  availabilityClass(book: LibraryBook): string {
    return book.inventoryCount > 0 ? 'available' : book.digitalAvailable ? 'digital' : 'loan';
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }

}
