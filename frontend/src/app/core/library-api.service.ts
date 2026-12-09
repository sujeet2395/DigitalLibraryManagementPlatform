import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from './api.service';

export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  category: string;
  description: string;
  inventoryCount: number;
  coverImageUrl?: string | null;
  digitalAvailable: boolean;
}

export interface BorrowRequest {
  userId: string;
  bookId: string;
  reservationOnly: boolean;
}

export interface ApiResponse {
  status: string;
  message: string;
  data: Record<string, unknown>;
}

export interface BorrowRecord {
  id: string;
  userId: string;
  bookId: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt?: string | null;
  status: 'BORROWED' | 'RESERVED' | 'RETURNED' | string;
}

@Injectable({ providedIn: 'root' })
export class LibraryApiService {
  constructor(private readonly api: ApiService) {}

  getBooks(): Observable<LibraryBook[]> {
    return this.api.get<LibraryBook[]>('/library/books');
  }

  getBorrowings(userId: string): Observable<BorrowRecord[]> {
    return this.api.get<BorrowRecord[]>(`/library/borrow/user/${encodeURIComponent(userId)}`);
  }

  borrowBook(request: BorrowRequest): Observable<ApiResponse> {
    return this.api.post<ApiResponse>('/library/borrow', request);
  }

  returnBook(recordId: string): Observable<ApiResponse> {
    return this.api.post<ApiResponse>(`/library/return/${encodeURIComponent(recordId)}`, {});
  }
}
