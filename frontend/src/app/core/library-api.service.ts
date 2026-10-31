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

@Injectable({ providedIn: 'root' })
export class LibraryApiService {
  constructor(private readonly api: ApiService) {}

  getBooks(): Observable<LibraryBook[]> {
    return this.api.get<LibraryBook[]>('/library/books');
  }

  borrowBook(request: BorrowRequest): Observable<ApiResponse> {
    return this.api.post<ApiResponse>('/library/borrow', request);
  }
}
