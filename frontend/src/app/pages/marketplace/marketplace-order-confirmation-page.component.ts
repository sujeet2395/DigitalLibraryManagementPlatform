import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { MarketplaceApiService, MarketplaceOrder } from '../../core/marketplace-api.service';

@Component({
  standalone: true,
  selector: 'app-marketplace-order-confirmation-page',
  imports: [CommonModule, RouterLink],
  template: `
    <main class="page">
      <header class="topbar"><a routerLink="/marketplace" class="brand">ScholarArchive <span>Marketplace</span></a></header>
      <p *ngIf="loading" class="state" role="status">Loading order confirmation…</p>
      <section *ngIf="error" class="state error" role="alert">{{ error }} <a *ngIf="loginRequired" routerLink="/login" [queryParams]="{ returnUrl: '/marketplace/orders/' + orderId + '/confirmation' }">Sign in</a><a *ngIf="!loginRequired" routerLink="/marketplace/orders">Go to My orders</a></section>
      <section *ngIf="!loading && order" class="confirmation">
        <div class="success-icon" aria-hidden="true">✓</div>
        <p class="eyebrow">ORDER CONFIRMED</p>
        <h1>Thank you for your order</h1>
        <p class="intro">Your resource is now listed in My orders.</p>
        <article class="order">
          <div class="order-head"><span>Order number</span><strong>{{ order.id }}</strong></div>
          <div class="order-head"><span>Placed on</span><strong>{{ order.createdAt | date:'medium' }}</strong></div>
          <div class="order-head"><span>Order status</span><strong class="status">{{ order.status }}</strong></div>
          <div class="line-item"><div><strong>{{ order.listingTitle }}</strong><span>{{ order.resourceType }}</span></div><strong>{{ order.amount === 0 ? 'Free' : ('$' + (order.amount | number:'1.2-2')) }}</strong></div>
          <div class="total"><strong>Total</strong><strong>{{ order.amount === 0 ? 'Free' : ('$' + (order.amount | number:'1.2-2')) }}</strong></div>
        </article>
        <p class="note">This confirmation reflects the order record created in ScholarArchive. Payment was not collected in this demo checkout.</p>
        <div class="actions"><a class="primary" routerLink="/marketplace/orders">View my orders</a><a class="secondary" [routerLink]="['/marketplace', order.listingId]">View resource</a></div>
      </section>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;background:#f7f8fb;color:#1c2432;font-family:Inter,Arial,sans-serif}.page{max-width:760px;margin:auto;padding:0 28px 54px}.topbar{height:72px;display:flex;align-items:center;border-bottom:1px solid #e3e7ed}.brand{font-weight:800;font-size:18px;color:#14264a;text-decoration:none}.brand span{color:#59708f;font-weight:500}.confirmation{margin:38px auto;padding:30px;border:1px solid #e1e5eb;border-radius:14px;background:white;text-align:center}.success-icon{display:grid;width:52px;height:52px;place-items:center;margin:0 auto 15px;border-radius:50%;background:#e6f5ec;color:#08723b;font-size:26px;font-weight:800}.eyebrow{margin:0;color:#08723b;font-size:10px;font-weight:800;letter-spacing:1.4px}.confirmation h1{margin:9px 0;color:#18243c;font:700 clamp(27px,5vw,35px) Georgia,serif}.intro{margin:0 0 23px;color:#687386;font-size:13px}.order{padding:18px;border:1px solid #e6e9ef;border-radius:9px;text-align:left}.order-head{display:flex;justify-content:space-between;gap:14px;margin-bottom:12px;color:#788296;font-size:11px}.order-head strong{max-width:70%;overflow-wrap:anywhere;color:#34435b;font-weight:600;text-align:right}.order-head .status{color:#08723b}.line-item{display:flex;justify-content:space-between;gap:12px;margin-top:17px;padding:16px 0;border-top:1px solid #e9ecf1;color:#24304a;font-size:13px}.line-item div{display:grid;gap:5px}.line-item span{color:#788296;font-size:10px}.total{display:flex;justify-content:space-between;padding-top:13px;border-top:1px solid #e9ecf1;color:#172849;font-size:14px}.note{margin:14px 0 0;color:#687386;font-size:10px;line-height:1.55}.actions{display:flex;justify-content:center;gap:10px;margin-top:22px}.primary,.secondary{display:inline-flex;justify-content:center;padding:11px 15px;border:1px solid #0649bd;border-radius:8px;text-decoration:none;font-size:12px;font-weight:700}.primary{background:#0649bd;color:white}.secondary{background:white;color:#0649bd}.state{margin-top:28px;padding:22px;border:1px solid #e1e5eb;border-radius:10px;background:white;color:#687386}.state a{margin-left:8px;color:#0750bd}.error{color:#9b2c2c}@media(max-width:600px){.page{padding:0 14px 35px}.topbar{height:62px}.brand{font-size:15px}.confirmation{margin:24px auto;padding:20px 15px}.order{padding:14px}.actions{flex-direction:column}.actions a{width:100%;box-sizing:border-box}}
  `]
})
export class MarketplaceOrderConfirmationPageComponent implements OnInit {
  order: MarketplaceOrder | null = null;
  orderId = '';
  loading = true;
  loginRequired = false;
  error = '';

  constructor(private readonly route: ActivatedRoute, readonly auth: AuthService, private readonly marketplace: MarketplaceApiService) {}

  ngOnInit(): void {
    const user = this.auth.getUser();
    this.orderId = this.route.snapshot.paramMap.get('orderId') ?? '';
    if (!user) { this.loading = false; this.loginRequired = true; this.error = 'Sign in to view this order confirmation.'; return; }
    if (!this.orderId) { this.loading = false; this.error = 'This order could not be found.'; return; }
    this.marketplace.getUserOrders(user.userId).subscribe({
      next: orders => {
        this.order = orders.find(item => item.id === this.orderId) ?? null;
        this.loading = false;
        if (!this.order) this.error = 'This order was not found in your account.';
      },
      error: () => { this.loading = false; this.error = 'Unable to load this order. Please check My orders.'; }
    });
  }
}
