import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';

@Component({
  standalone: true,
  selector: 'app-library-page',
  imports: [CommonModule, FormsModule],
  template: `
    <section class="grid grid-2">
      <article class="card">
        <h2 class="section-title">Add Book</h2>
        <div class="form-row">
          <input [(ngModel)]="book.title" placeholder="Title" />
          <input [(ngModel)]="book.author" placeholder="Author" />
          <input [(ngModel)]="book.category" placeholder="Category" />
          <textarea [(ngModel)]="book.description" placeholder="Description"></textarea>
          <input [(ngModel)]="book.inventoryCount" type="number" placeholder="Inventory" />
          <input [(ngModel)]="book.coverImageUrl" placeholder="Cover image URL" />
          <label><input type="checkbox" [(ngModel)]="book.digitalAvailable" /> Digital available</label>
          <button (click)="createBook()">Save Book</button>
        </div>
      </article>

      <article class="card">
        <h2 class="section-title">Borrow / Reserve</h2>
        <div class="form-row">
          <input [(ngModel)]="borrow.userId" placeholder="User ID" />
          <select [(ngModel)]="borrow.bookId">
            <option *ngFor="let item of books" [ngValue]="item.id">{{ item.title }}</option>
          </select>
          <label><input type="checkbox" [(ngModel)]="borrow.reservationOnly" /> Reservation only</label>
          <button (click)="borrowBook()">Submit</button>
        </div>
      </article>
    </section>

    <section class="card">
      <h2 class="section-title">Catalog</h2>
      <div class="grid grid-2">
        <article class="card" *ngFor="let item of books">
          <h3>{{ item.title }}</h3>
          <p class="small">{{ item.author }} | {{ item.category }}</p>
          <p>{{ item.description }}</p>
          <p>
            <span class="badge">Inventory: {{ item.inventoryCount }}</span>
            <span class="badge">Rating: {{ item.averageRating || 0 }}</span>
          </p>
        </article>
      </div>
    </section>
  `
})
export class LibraryPageComponent implements OnInit {
  books: Array<any> = [];

  book = {
    title: 'Enterprise Architecture Patterns',
    author: 'Martin Flow',
    category: 'Software Engineering',
    description: 'A practical guide for scalable distributed systems.',
    inventoryCount: 20,
    coverImageUrl: 'https://cdn.demo.digitallibrary.org/books/architecture.jpg',
    digitalAvailable: true
  };

  borrow = {
    userId: '',
    bookId: '',
    reservationOnly: false
  };

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.loadBooks();
  }

  createBook(): void {
    this.api.post('/library/books', this.book).subscribe({
      next: () => this.loadBooks(),
      error: () => undefined
    });
  }

  borrowBook(): void {
    this.api.post('/library/borrow', this.borrow).subscribe();
  }

  private loadBooks(): void {
    this.api.get<Array<any>>('/library/books').subscribe((result) => {
      this.books = result;
      console.log('Books loaded:', this.books, result);
      if (result.length > 0) {
        this.borrow.bookId = result[0].id;
      }
    });
  }
}

