import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { MarketplaceApiService, MarketplaceListing, MarketplaceReview } from '../../core/marketplace-api.service';
import { environment } from '../../../environments/environment';

@Component({
  standalone: true,
  selector: 'app-marketplace-listing-detail-page',
  imports: [CommonModule, RouterLink],
  template: `
    <main class="page">
      <header class="topbar"><a routerLink="/marketplace" class="brand">ScholarArchive <span>Marketplace</span></a><a *ngIf="auth.isLoggedIn()" routerLink="/marketplace/orders" class="orders-link">My orders</a></header>
      <nav class="breadcrumbs"><a routerLink="/marketplace">Marketplace</a><span>/</span><span>Resource details</span></nav>
      <p *ngIf="loading" class="state" role="status">Loading resource details…</p>
      <div *ngIf="error" class="state error" role="alert">{{ error }} <a routerLink="/marketplace">Back to marketplace</a></div>
      <article *ngIf="!loading && listing" class="listing">
        <div class="cover"><img *ngIf="imageUrl && !brokenImage" [src]="imageUrl" [alt]="listing.title + ' preview'" (error)="brokenImage = true" /><span *ngIf="!imageUrl || brokenImage">{{ listing.resourceType }}</span></div>
        <section class="copy">
          <div class="meta"><span>{{ listing.resourceType }}</span><span>{{ listing.institutionalAccessOnly ? 'Institutional access' : 'Open access' }}</span></div>
          <h1>{{ listing.title }}</h1>
          <p class="rating" *ngIf="listing.averageRating > 0">★ {{ listing.averageRating | number:'1.1-1' }} average rating</p>
          <p class="description">{{ listing.description }}</p>
          <div class="purchase"><strong>{{ listing.price === 0 ? 'Free' : ('$' + (listing.price | number:'1.2-2')) }}</strong>
            <a *ngIf="auth.isLoggedIn()" class="primary" [routerLink]="['/marketplace/checkout', listing.id]">{{ listing.price === 0 ? 'Get resource' : 'Continue to checkout' }}</a>
            <a *ngIf="!auth.isLoggedIn()" class="primary" routerLink="/login" [queryParams]="{ returnUrl: '/marketplace/checkout/' + listing.id }">Sign in to continue</a>
          </div>
        </section>
      </article>
      <section *ngIf="!loading && listing" class="reviews">
        <div class="section-heading"><div><p class="eyebrow">COMMUNITY FEEDBACK</p><h2>Reviews</h2></div><span>{{ reviews.length }} {{ reviews.length === 1 ? 'review' : 'reviews' }}</span></div>
        <p *ngIf="reviewsLoading" class="state" role="status">Loading reviews…</p>
        <p *ngIf="reviewsError" class="state error" role="alert">{{ reviewsError }} <button type="button" (click)="loadReviews(listing!.id)">Retry</button></p>
        <div *ngIf="!reviewsLoading && !reviewsError && reviews.length" class="review-list">
          <article *ngFor="let review of reviews" class="review"><div class="review-meta"><strong>★ {{ review.rating }} / 5</strong><time>{{ review.createdAt | date:'mediumDate' }}</time></div><p>{{ review.comment }}</p></article>
        </div>
        <p *ngIf="!reviewsLoading && !reviewsError && !reviews.length" class="empty">No reviews yet. You can review this resource after ordering it.</p>
      </section>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;background:#f7f8fb;color:#1c2432;font-family:Inter,Arial,sans-serif}.page{max-width:1100px;margin:auto;padding:0 28px 54px}.topbar{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e3e7ed}.brand{font-weight:800;font-size:18px;color:#14264a;text-decoration:none}.brand span{color:#59708f;font-weight:500}.orders-link,.breadcrumbs a{color:#0750bd;text-decoration:none;font-size:13px;font-weight:700}.breadcrumbs{display:flex;gap:9px;margin:23px 0;color:#778195;font-size:12px}.listing{display:grid;grid-template-columns:minmax(280px,.85fr) 1.15fr;gap:32px;padding:26px;border:1px solid #e1e5eb;border-radius:13px;background:white}.cover{min-height:320px;display:grid;place-items:center;overflow:hidden;border-radius:9px;background:#e9eff9;color:#607697;font:700 22px Georgia,serif}.cover img{width:100%;height:100%;min-height:320px;object-fit:cover}.copy{padding:8px 0}.meta{display:flex;flex-wrap:wrap;gap:8px}.meta span{padding:6px 9px;border-radius:18px;background:#edf3ff;color:#375781;font-size:10px;font-weight:800}.copy h1{margin:18px 0 7px;color:#18243c;font:700 clamp(27px,4vw,38px) Georgia,serif}.rating{color:#916509;font-size:13px;font-weight:700}.description{white-space:pre-line;color:#657188;font-size:14px;line-height:1.75}.purchase{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:27px;padding-top:20px;border-top:1px solid #e7eaf0}.purchase strong{color:#172849;font-size:24px}.primary{display:inline-flex;justify-content:center;padding:12px 17px;border-radius:8px;background:#0649bd;color:#fff;text-decoration:none;font-size:13px;font-weight:700}.reviews{margin-top:28px;padding:25px;border:1px solid #e1e5eb;border-radius:13px;background:white}.section-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:17px}.eyebrow{margin:0 0 5px;color:#0750bd;font-size:10px;font-weight:800;letter-spacing:1.4px}.section-heading h2{margin:0;color:#18243c;font:700 25px Georgia,serif}.section-heading>span{color:#687386;font-size:12px}.review-list{display:grid;gap:12px}.review{padding:15px;border:1px solid #e7eaf0;border-radius:9px}.review-meta{display:flex;justify-content:space-between;color:#314461;font-size:12px}.review-meta time{color:#838d9d;font-weight:400}.review p,.empty{margin:10px 0 0;color:#657188;font-size:13px;line-height:1.6}.state{padding:22px;border:1px solid #e1e5eb;border-radius:10px;background:white;color:#687386}.state button,.state a{margin-left:8px;color:#0750bd}.error{color:#9b2c2c}.empty{padding:15px 0}@media(max-width:700px){.page{padding:0 14px 35px}.topbar{height:62px}.brand{font-size:15px}.listing{grid-template-columns:1fr;gap:18px;padding:15px}.cover,.cover img{min-height:210px}.purchase{align-items:flex-start;flex-direction:column}.reviews{padding:17px}}
  `]
})
export class MarketplaceListingDetailPageComponent implements OnInit {
  listing: MarketplaceListing | null = null;
  reviews: MarketplaceReview[] = [];
  loading = true;
  reviewsLoading = false;
  brokenImage = false;
  error = '';
  reviewsError = '';

  constructor(private readonly route: ActivatedRoute, readonly auth: AuthService, private readonly marketplace: MarketplaceApiService) {}

  get imageUrl(): string {
    const url = this.listing?.imageUrl ?? '';
    return url.startsWith('/api/') ? `${environment.apiBaseUrl}${url.slice(4)}` : url;
  }

  ngOnInit(): void {
    const listingId = this.route.snapshot.paramMap.get('listingId');
    if (!listingId) { this.loading = false; this.error = 'This resource could not be found.'; return; }
    this.marketplace.getListings().subscribe({
      next: listings => {
        this.listing = listings.find(item => item.id === listingId) ?? null;
        this.loading = false;
        if (!this.listing) this.error = 'This resource is no longer available.';
        else this.loadReviews(listingId);
      },
      error: () => { this.loading = false; this.error = 'Unable to load this resource. Please try again.'; }
    });
  }

  loadReviews(listingId: string): void {
    this.reviewsLoading = true;
    this.reviewsError = '';
    this.marketplace.getListingReviews(listingId).subscribe({
      next: reviews => { this.reviews = reviews; this.reviewsLoading = false; },
      error: () => { this.reviewsLoading = false; this.reviewsError = 'Unable to load reviews.'; }
    });
  }
}
