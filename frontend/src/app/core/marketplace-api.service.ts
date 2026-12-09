import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from './api.service';

export interface MarketplaceListing {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  price: number;
  imageUrl?: string | null;
  resourceType: string;
  institutionalAccessOnly: boolean;
  status: string;
  createdAt?: string | null;
  averageRating: number;
}

export interface CreateMarketplaceListing {
  sellerId: string;
  title: string;
  description: string;
  price: number;
  imageUrl?: string | null;
  resourceType: string;
  institutionalAccessOnly: boolean;
  status: 'DRAFT' | 'PUBLISHED';
}

export interface MarketplaceReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface MarketplaceOrder {
  id: string;
  listingId: string;
  amount: number;
  status: string;
  createdAt: string;
  listingTitle: string;
  resourceType: string;
  imageUrl?: string | null;
  reviewed: boolean;
  averageRating: number;
}

export interface PlaceOrderResponse {
  status: string;
  message: string;
  timestamp: string;
  data: {
    orderId: string;
    listingId: string;
    amount: number;
    orderStatus: string;
    createdAt: string;
  };
}

@Injectable({ providedIn: 'root' })
export class MarketplaceApiService {
  constructor(private readonly api: ApiService) {}

  getListings(): Observable<MarketplaceListing[]> {
    return this.api.get<MarketplaceListing[]>('/marketplace/listings');
  }

  getListingReviews(listingId: string): Observable<MarketplaceReview[]> {
    return this.api.get<MarketplaceReview[]>(`/marketplace/listings/${listingId}/reviews`);
  }

  createListing(request: CreateMarketplaceListing): Observable<unknown> {
    return this.api.post('/marketplace/listings', request);
  }

  upload(file: File): Observable<{ url: string; fileName: string }> {
    return this.api.upload('/media/upload', file);
  }

  placeOrder(buyerId: string, listingId: string): Observable<PlaceOrderResponse> {
    return this.api.post<PlaceOrderResponse>('/marketplace/orders', { buyerId, listingId });
  }

  getUserOrders(userId: string): Observable<MarketplaceOrder[]> {
    return this.api.get<MarketplaceOrder[]>(`/marketplace/orders/user/${userId}`);
  }

  addReview(listingId: string, reviewerId: string, rating: number, comment: string): Observable<unknown> {
    return this.api.post(`/marketplace/listings/${listingId}/reviews`, { reviewerId, rating, comment });
  }
}
