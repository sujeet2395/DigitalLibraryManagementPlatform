import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { MarketplaceApiService, MarketplaceOrder } from '../../core/marketplace-api.service';
import { environment } from '../../../environments/environment';

interface ReviewDraft { rating: number; comment: string; }

@Component({
  standalone: true,
  selector: 'app-marketplace-orders-page',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="page">
      <header class="topbar"><a routerLink="/marketplace" class="brand">ScholarArchive <span>Marketplace</span></a><a routerLink="/marketplace" class="back">Continue browsing</a></header>
      <div class="heading"><div><p class="eyebrow">YOUR MARKETPLACE ACCOUNT</p><h1>My orders</h1><p>Review purchases and share feedback on resources you have ordered.</p></div><a routerLink="/marketplace" class="browse">Browse resources</a></div>
      <p *ngIf="loginRequired" class="state">Sign in to view your orders. <a routerLink="/login" [queryParams]="{ returnUrl: '/marketplace/orders' }">Sign in</a></p>
      <p *ngIf="loading" class="state" role="status">Loading your orders…</p>
      <div *ngIf="error" class="state error" role="alert">{{ error }} <button type="button" (click)="loadOrders()">Retry</button></div>
      <section *ngIf="!loading && !error && !loginRequired && !orders.length" class="empty"><div class="empty-icon">▤</div><h2>No orders yet</h2><p>Resources you confirm at checkout will appear here.</p><a routerLink="/marketplace" class="browse">Explore marketplace</a></section>
      <section *ngIf="!loading && !error && orders.length" class="order-list" aria-label="Your marketplace orders">
        <article *ngFor="let order of orders" class="order-card">
          <div class="order-head"><span>Order <strong>{{ order.id }}</strong></span><span class="status">{{ order.status }}</span></div>
          <div class="order-body">
            <div class="cover"><img *ngIf="imageUrl(order)" [src]="imageUrl(order)" [alt]="order.listingTitle + ' preview'" /></div>
            <div class="item-copy"><span class="type">{{ order.resourceType }}</span><h2>{{ order.listingTitle }}</h2><p>Placed {{ order.createdAt | date:'mediumDate' }} · {{ order.amount === 0 ? 'Free' : ('$' + (order.amount | number:'1.2-2')) }}</p><p *ngIf="order.averageRating > 0" class="rating">Current rating: ★ {{ order.averageRating | number:'1.1-1' }}</p></div>
            <a class="details" [routerLink]="['/marketplace', order.listingId]">View resource</a>
          </div>
          <div class="order-actions">
            <span *ngIf="order.reviewed" class="reviewed">✓ Review submitted</span>
            <button *ngIf="!order.reviewed && reviewingId !== order.id" type="button" class="review-button" (click)="startReview(order)">Write a review</button>
          </div>
          <form *ngIf="reviewingId === order.id" class="review-form" (ngSubmit)="submitReview(order)">
            <h3>Review this resource</h3>
            <fieldset><legend>Your rating</legend><label *ngFor="let rating of ratings"><input type="radio" [name]="'rating-' + order.id" [value]="rating" [(ngModel)]="drafts[order.id].rating" required /><span>{{ rating }} ★</span></label></fieldset>
            <label class="comment-label">Your feedback<textarea name="comment" [(ngModel)]="drafts[order.id].comment" required maxlength="2000" rows="4" placeholder="What should other learners know about this resource?"></textarea></label>
            <p *ngIf="reviewErrors[order.id]" class="form-error" role="alert">{{ reviewErrors[order.id] }}</p>
            <div class="form-actions"><button type="button" class="cancel" (click)="cancelReview(order.id)">Cancel</button><button type="submit" class="primary" [disabled]="submittingId === order.id">{{ submittingId === order.id ? 'Submitting…' : 'Submit review' }}</button></div>
          </form>
        </article>
      </section>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;background:#f7f8fb;color:#1c2432;font-family:Inter,Arial,sans-serif}.page{max-width:1050px;margin:auto;padding:0 28px 54px}.topbar{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e3e7ed}.brand{font-weight:800;font-size:18px;color:#14264a;text-decoration:none}.brand span{color:#59708f;font-weight:500}.back,.details{color:#0750bd;text-decoration:none;font-size:12px;font-weight:700}.heading{display:flex;align-items:center;justify-content:space-between;gap:20px;margin:37px 0 25px}.eyebrow{margin:0 0 7px;color:#0750bd;font-size:10px;font-weight:800;letter-spacing:1.4px}.heading h1{margin:0;color:#18243c;font:700 34px Georgia,serif}.heading p:last-child{margin:8px 0;color:#687386;font-size:13px}.browse,.primary{display:inline-flex;justify-content:center;padding:11px 15px;border:0;border-radius:8px;background:#0649bd;color:white;text-decoration:none;font-size:12px;font-weight:700;cursor:pointer}.order-list{display:grid;gap:15px}.order-card,.empty,.state{border:1px solid #e1e5eb;border-radius:12px;background:white}.order-card{padding:18px 20px}.order-head{display:flex;justify-content:space-between;align-items:center;padding-bottom:13px;border-bottom:1px solid #e9ecf1;color:#778195;font-size:11px}.order-head strong{color:#34435b;font-weight:600}.status{padding:5px 9px;border-radius:16px;background:#eaf6ef;color:#08723b;font-size:10px;font-weight:800}.order-body{display:flex;align-items:center;gap:16px;padding:16px 0}.cover{width:65px;height:72px;flex:none;display:grid;place-items:center;overflow:hidden;border-radius:6px;background:#e9eff9;color:#607697}.cover img{width:100%;height:100%;object-fit:cover}.item-copy{flex:1;min-width:0}.type{color:#0750bd;font-size:9px;font-weight:800;text-transform:uppercase}.item-copy h2{margin:5px 0;color:#24304a;font-size:15px}.item-copy p{margin:0;color:#778195;font-size:11px}.item-copy .rating{margin-top:6px;color:#916509}.order-actions{display:flex;justify-content:flex-end;padding-top:12px;border-top:1px solid #edf0f4}.review-button,.cancel{padding:8px 12px;border:1px solid #cbd4e2;border-radius:7px;background:white;color:#174a9c;font-size:11px;font-weight:700;cursor:pointer}.reviewed{color:#08723b;font-size:11px;font-weight:700}.review-form{margin-top:14px;padding:17px;border-radius:9px;background:#f8f9fc}.review-form h3{margin:0 0 13px;font-size:14px}.review-form fieldset{display:flex;gap:8px;margin:0 0 14px;padding:0;border:0}.review-form legend,.comment-label{margin-bottom:7px;color:#47536a;font-size:11px;font-weight:700}.review-form fieldset label input{position:absolute;opacity:0}.review-form fieldset label span{display:block;padding:8px 10px;border:1px solid #d9dfe8;border-radius:7px;background:white;color:#5a6880;font-size:11px;cursor:pointer}.review-form fieldset label input:checked+span{border-color:#0750bd;background:#edf3ff;color:#0649bd}.review-form fieldset label input:focus-visible+span{outline:2px solid #0750bd;outline-offset:2px}.comment-label{display:block}.comment-label textarea{box-sizing:border-box;width:100%;display:block;margin-top:7px;padding:10px;border:1px solid #d9dfe8;border-radius:7px;background:white;font:inherit;font-size:12px;resize:vertical}.form-error{color:#a52b32;font-size:11px}.form-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:11px}.primary:disabled{opacity:.55;cursor:wait}.empty,.state{padding:30px;color:#687386}.empty{text-align:center}.empty-icon{color:#0750bd;font-size:28px}.empty h2{margin:8px 0;color:#24304a}.empty p{margin:0 0 18px;font-size:13px}.error{color:#9b2c2c}.state button,.state a{margin-left:7px;color:#0750bd}.state button{border:0;background:none;cursor:pointer}@media(max-width:650px){.page{padding:0 14px 35px}.topbar{height:62px}.brand{font-size:15px}.heading{align-items:flex-start;flex-direction:column;margin:26px 0 20px}.heading h1{font-size:29px}.order-card{padding:14px}.order-body{align-items:flex-start;gap:10px}.cover{width:52px;height:61px}.item-copy h2{font-size:13px}.details{align-self:center}.review-form fieldset{gap:5px}.review-form fieldset label span{padding:7px;font-size:10px}}
  `]
})
export class MarketplaceOrdersPageComponent implements OnInit {
  readonly ratings = [1, 2, 3, 4, 5];
  orders: MarketplaceOrder[] = [];
  drafts: Record<string, ReviewDraft> = {};
  reviewErrors: Record<string, string> = {};
  loading = true;
  loginRequired = false;
  error = '';
  reviewingId = '';
  submittingId = '';

  constructor(readonly auth: AuthService, private readonly marketplace: MarketplaceApiService) {}

  ngOnInit(): void { this.loadOrders(); }

  loadOrders(): void {
    const user = this.auth.getUser();
    if (!user) { this.loading = false; this.loginRequired = true; return; }
    this.loading = true;
    this.error = '';
    this.marketplace.getUserOrders(user.userId).subscribe({
      next: orders => {
        this.orders = orders;
        this.drafts = Object.fromEntries(orders.map(order => [order.id, { rating: 5, comment: '' }]));
        this.loading = false;
      },
      error: () => { this.loading = false; this.error = 'Unable to load your orders.'; }
    });
  }

  imageUrl(order: MarketplaceOrder): string {
    const url = order.imageUrl ?? '';
    return url.startsWith('/api/') ? `${environment.apiBaseUrl}${url.slice(4)}` : url;
  }

  startReview(order: MarketplaceOrder): void {
    this.reviewingId = order.id;
    this.reviewErrors[order.id] = '';
    this.drafts[order.id] ??= { rating: 5, comment: '' };
  }

  cancelReview(orderId: string): void { this.reviewingId = ''; this.reviewErrors[orderId] = ''; }

  submitReview(order: MarketplaceOrder): void {
    const user = this.auth.getUser();
    const draft = this.drafts[order.id];
    if (!user || !draft || !draft.comment.trim() || draft.rating < 1 || draft.rating > 5 || this.submittingId) {
      if (draft && !draft.comment.trim()) this.reviewErrors[order.id] = 'Add a comment before submitting your review.';
      return;
    }
    this.submittingId = order.id;
    this.reviewErrors[order.id] = '';
    this.marketplace.addReview(order.listingId, user.userId, draft.rating, draft.comment.trim()).subscribe({
      next: () => {
        this.orders = this.orders.map(item => item.listingId === order.listingId ? { ...item, reviewed: true } : item);
        this.reviewingId = '';
        this.submittingId = '';
      },
      error: (error: HttpErrorResponse) => {
        this.submittingId = '';
        this.reviewErrors[order.id] = error.status === 409
          ? 'You have already reviewed this resource.'
          : error.status === 403
            ? 'A completed order is required before you can review this resource.'
            : 'Unable to submit your review. Please try again.';
      }
    });
  }
}
