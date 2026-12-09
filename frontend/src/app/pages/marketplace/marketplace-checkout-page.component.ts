import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { MarketplaceApiService, MarketplaceListing } from '../../core/marketplace-api.service';
import { environment } from '../../../environments/environment';

@Component({
  standalone: true,
  selector: 'app-marketplace-checkout-page',
  imports: [CommonModule, RouterLink],
  template: `
    <main class="page">
      <header class="topbar"><a routerLink="/marketplace" class="brand">ScholarArchive <span>Marketplace</span></a><a routerLink="/marketplace/orders" class="orders-link">My orders</a></header>
      <nav class="breadcrumbs"><a routerLink="/marketplace">Marketplace</a><span>/</span><a *ngIf="listing" [routerLink]="['/marketplace', listing.id]">Resource details</a><span>/</span><span>Checkout</span></nav>
      <section *ngIf="loginRequired" class="state"><h1>Sign in to continue</h1><p>Your order will be linked to your account.</p><a class="primary" routerLink="/login" [queryParams]="{ returnUrl: returnUrl }">Sign in</a></section>
      <p *ngIf="loading" class="state" role="status">Loading checkout…</p>
      <section *ngIf="error" class="state error" role="alert">{{ error }} <a routerLink="/marketplace">Return to marketplace</a></section>
      <section *ngIf="!loading && listing && !loginRequired" class="checkout">
        <div class="heading"><p class="eyebrow">SECURE CHECKOUT</p><h1>Review your order</h1><p>Check the resource and total before confirming.</p></div>
        <article class="item">
          <div class="cover"><img *ngIf="imageUrl && !brokenImage" [src]="imageUrl" [alt]="listing.title + ' preview'" (error)="brokenImage = true" /><span *ngIf="!imageUrl || brokenImage">{{ listing.resourceType }}</span></div>
          <div class="item-copy"><span class="type">{{ listing.resourceType }}</span><h2>{{ listing.title }}</h2><p>{{ listing.institutionalAccessOnly ? 'Institutional access' : 'Open access' }}</p></div>
          <strong class="item-price">{{ listing.price === 0 ? 'Free' : ('$' + (listing.price | number:'1.2-2')) }}</strong>
        </article>
        <section class="summary"><h2>Order summary</h2><div><span>Resource</span><span>{{ listing.price === 0 ? 'Free' : ('$' + (listing.price | number:'1.2-2')) }}</span></div><div class="total"><strong>Total</strong><strong>{{ listing.price === 0 ? 'Free' : ('$' + (listing.price | number:'1.2-2')) }}</strong></div>
          <p class="checkout-note">This checkout records your order in ScholarArchive. Payment details are not collected by this demo.</p>
          <p *ngIf="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
          <div class="actions"><a [routerLink]="['/marketplace', listing.id]">Back to resource</a><button type="button" class="primary" (click)="confirmOrder()" [disabled]="placing">{{ placing ? 'Confirming…' : 'Confirm order' }}</button></div>
        </section>
      </section>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;background:#f7f8fb;color:#1c2432;font-family:Inter,Arial,sans-serif}.page{max-width:980px;margin:auto;padding:0 28px 54px}.topbar{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e3e7ed}.brand{font-weight:800;font-size:18px;color:#14264a;text-decoration:none}.brand span{color:#59708f;font-weight:500}.orders-link,.breadcrumbs a{color:#0750bd;text-decoration:none;font-size:13px;font-weight:700}.breadcrumbs{display:flex;gap:9px;margin:23px 0;color:#778195;font-size:12px}.heading{margin:30px 0 20px}.eyebrow{margin:0 0 7px;color:#0750bd;font-size:10px;font-weight:800;letter-spacing:1.4px}.heading h1,.state h1{margin:0;color:#18243c;font:700 32px Georgia,serif}.heading p:last-child,.state p{color:#687386;font-size:13px}.checkout{max-width:780px;margin:auto}.item,.summary,.state{border:1px solid #e1e5eb;border-radius:12px;background:white}.item{display:flex;align-items:center;gap:18px;padding:18px}.cover{width:90px;height:100px;flex:none;display:grid;place-items:center;overflow:hidden;border-radius:7px;background:#e9eff9;color:#607697;font-size:12px}.cover img{width:100%;height:100%;object-fit:cover}.item-copy{flex:1;min-width:0}.type{color:#0750bd;font-size:10px;font-weight:800;text-transform:uppercase}.item-copy h2{margin:7px 0;color:#24304a;font-size:17px}.item-copy p{margin:0;color:#778195;font-size:12px}.item-price{color:#172849;white-space:nowrap}.summary{margin-top:17px;padding:23px}.summary h2{margin:0 0 18px;color:#26344d;font-size:16px}.summary>div{display:flex;justify-content:space-between;margin:13px 0;color:#687386;font-size:13px}.summary .total{margin-top:17px;padding-top:16px;border-top:1px solid #e6e9ef;color:#18243c;font-size:16px}.checkout-note{padding:12px;border-radius:7px;background:#f4f7fc;color:#64718a;font-size:11px;line-height:1.5}.actions{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:20px}.actions>a{color:#0750bd;text-decoration:none;font-size:12px;font-weight:700}.primary{display:inline-flex;justify-content:center;padding:12px 18px;border:0;border-radius:8px;background:#0649bd;color:white;text-decoration:none;font-size:13px;font-weight:700;cursor:pointer}.primary:disabled{opacity:.55;cursor:wait}.state{padding:28px;color:#687386}.state a:not(.primary){margin-left:8px;color:#0750bd}.error,.form-error{color:#9b2c2c}.form-error{font-size:12px}@media(max-width:620px){.page{padding:0 14px 35px}.topbar{height:62px}.brand{font-size:15px}.item{align-items:flex-start;gap:12px;padding:13px}.cover{width:66px;height:78px}.item-copy h2{font-size:14px}.item-price{font-size:13px}.summary{padding:17px}.actions{align-items:stretch;flex-direction:column-reverse}.actions .primary{width:100%;box-sizing:border-box}}
  `]
})
export class MarketplaceCheckoutPageComponent implements OnInit {
  listing: MarketplaceListing | null = null;
  loading = true;
  loginRequired = false;
  placing = false;
  brokenImage = false;
  error = '';
  errorMessage = '';
  listingId = '';

  constructor(private readonly route: ActivatedRoute, private readonly router: Router, readonly auth: AuthService, private readonly marketplace: MarketplaceApiService) {}

  get returnUrl(): string { return `/marketplace/checkout/${this.listingId}`; }
  get imageUrl(): string {
    const url = this.listing?.imageUrl ?? '';
    return url.startsWith('/api/') ? `${environment.apiBaseUrl}${url.slice(4)}` : url;
  }

  ngOnInit(): void {
    this.listingId = this.route.snapshot.paramMap.get('listingId') ?? '';
    if (!this.auth.getUser()) { this.loading = false; this.loginRequired = true; return; }
    if (!this.listingId) { this.loading = false; this.error = 'This resource could not be found.'; return; }
    this.marketplace.getListings().subscribe({
      next: listings => {
        this.listing = listings.find(item => item.id === this.listingId) ?? null;
        this.loading = false;
        if (!this.listing) this.error = 'This resource is no longer available.';
      },
      error: () => { this.loading = false; this.error = 'Unable to load checkout. Please try again.'; }
    });
  }

  confirmOrder(): void {
    const user = this.auth.getUser();
    if (!user || !this.listing || this.placing) return;
    this.placing = true;
    this.errorMessage = '';
    this.marketplace.placeOrder(user.userId, this.listing.id).subscribe({
      next: result => {
        if (!result.data?.orderId) {
          this.placing = false;
          this.errorMessage = 'The order response was incomplete. Check My orders before trying again.';
          return;
        }
        void this.router.navigate(['/marketplace/orders', result.data.orderId, 'confirmation']);
      },
      error: () => {
        this.placing = false;
        this.errorMessage = 'Unable to confirm the order. Check My orders before retrying.';
      }
    });
  }
}
