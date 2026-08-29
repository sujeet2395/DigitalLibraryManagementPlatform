import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';

@Component({
  standalone: true,
  selector: 'app-marketplace-page',
  imports: [CommonModule, FormsModule],
  template: `
    <section class="grid grid-2">
      <article class="card">
        <h2 class="section-title">Create Service Listing</h2>
        <div class="form-row">
          <input [(ngModel)]="listing.sellerId" placeholder="Seller ID" />
          <input [(ngModel)]="listing.title" placeholder="Listing title" />
          <textarea [(ngModel)]="listing.description" placeholder="Description"></textarea>
          <input [(ngModel)]="listing.price" type="number" placeholder="Price" />
          <input [(ngModel)]="listing.imageUrl" placeholder="Image URL" />
          <button (click)="createListing()">Create Listing</button>
        </div>
      </article>

      <article class="card">
        <h2 class="section-title">Place Order</h2>
        <div class="form-row">
          <input [(ngModel)]="order.buyerId" placeholder="Buyer ID" />
          <select [(ngModel)]="order.listingId">
            <option *ngFor="let item of listings" [ngValue]="item.id">{{ item.title }}</option>
          </select>
          <button (click)="placeOrder()">Pay Now</button>
        </div>
      </article>
    </section>

    <section class="card">
      <h2 class="section-title">Listings</h2>
      <div class="grid grid-2">
        <article class="card" *ngFor="let item of listings">
          <h3>{{ item.title }}</h3>
          <p>{{ item.description }}</p>
          <p class="small">Price: {{ item.price }} | Rating: {{ item.averageRating }}</p>
          <div class="form-row">
            <input [(ngModel)]="review.reviewerId" placeholder="Reviewer ID" />
            <input [(ngModel)]="review.rating" type="number" min="1" max="5" placeholder="Rating 1-5" />
            <input [(ngModel)]="review.comment" placeholder="Review" />
            <button (click)="addReview(item.id)">Add Review</button>
          </div>
        </article>
      </div>
    </section>
  `
})
export class MarketplacePageComponent implements OnInit {
  listings: Array<any> = [];

  listing = {
    sellerId: '',
    title: 'One-to-One Data Structures Mentoring',
    description: 'Live mentoring session for interviews and practical project guidance.',
    price: 99,
    imageUrl: 'https://cdn.demo.digitallibrary.org/services/mentoring.png'
  };

  order = {
    buyerId: '',
    listingId: ''
  };

  review = {
    reviewerId: '',
    rating: 5,
    comment: 'Excellent value.'
  };

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.loadListings();
  }

  createListing(): void {
    this.api.post('/marketplace/listings', this.listing).subscribe({
      next: () => this.loadListings(),
      error: () => undefined
    });
  }

  placeOrder(): void {
    this.api.post('/marketplace/orders', this.order).subscribe();
  }

  addReview(listingId: string): void {
    this.api.post(`/marketplace/listings/${listingId}/reviews`, this.review).subscribe({
      next: () => this.loadListings(),
      error: () => undefined
    });
  }

  private loadListings(): void {
    this.api.get<Array<any>>('/marketplace/listings').subscribe((result) => {
      this.listings = result;
      console.log('Listings loaded:', this.listings, result);
      if (result.length > 0) {
        this.order.listingId = result[0].id;
      }
    });
  }
}

