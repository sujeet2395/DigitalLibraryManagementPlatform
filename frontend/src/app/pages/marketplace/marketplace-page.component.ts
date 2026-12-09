import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { MarketplaceApiService, MarketplaceListing } from '../../core/marketplace-api.service';
import { environment } from '../../../environments/environment';

@Component({
  standalone: true,
  selector: 'app-marketplace-page',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="marketplace-page">
      <header class="topbar"><a routerLink="/" class="brand">ScholarArchive <span>Marketplace</span></a><nav class="top-actions"><a *ngIf="auth.isLoggedIn()" routerLink="/marketplace/orders" class="orders-link">My orders</a><a routerLink="/marketplace/listings/new" class="publish">Publish a resource</a></nav></header>
      <section class="intro"><p class="eyebrow">SCHOLARARCHIVE MARKETPLACE</p><h1>Discover academic resources</h1><p>Explore research, datasets, courses, and archival materials shared by the community.</p></section>
      <section class="catalog" aria-label="Marketplace catalogue">
        <aside class="filters">
          <div class="filter-heading"><h2>Filters</h2><button type="button" (click)="clearFilters()" [disabled]="!query && type === 'All resources' && access === 'all'">Clear all</button></div>
          <label class="field-label" for="resource-search">Search resources</label>
          <input id="resource-search" class="input" [(ngModel)]="query" (ngModelChange)="resetPage()" placeholder="Title or description" />
          <label class="field-label" for="resource-type">Resource type</label>
          <select id="resource-type" class="input" [(ngModel)]="type" (ngModelChange)="resetPage()">
            <option>All resources</option><option>E-book</option><option>Dataset</option><option>Research Paper</option><option>Video Course</option><option>Archive Collection</option>
          </select>
          <label class="field-label" for="access-type">Access</label>
          <select id="access-type" class="input" [(ngModel)]="access" (ngModelChange)="resetPage()">
            <option value="all">All access types</option><option value="institutional">Institutional access</option><option value="open">Open access</option>
          </select>
          <label class="field-label" for="sort-listings">Sort by</label>
          <select id="sort-listings" class="input" [(ngModel)]="sort" (ngModelChange)="resetPage()">
            <option value="recent">Recently added</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="rating">Top rated</option>
          </select>
        </aside>
        <section class="results">
          <div class="results-heading"><div><h2>Resource catalogue</h2><p>{{ filteredListings.length }} {{ filteredListings.length === 1 ? 'resource' : 'resources' }} found</p></div></div>
          <div *ngIf="loading" class="state" role="status">Loading resources…</div>
          <div *ngIf="error" class="state error" role="alert">{{ error }} <button type="button" (click)="loadListings()">Retry</button></div>
          <div *ngIf="!loading && !error && pagedListings.length" class="listing-grid">
            <article class="listing-card" *ngFor="let listing of pagedListings">
              <div class="cover"><img *ngIf="imageUrl(listing) && !brokenImages.has(listing.id)" [src]="imageUrl(listing)" [alt]="listing.title + ' preview'" (error)="brokenImages.add(listing.id)" /><span *ngIf="!imageUrl(listing) || brokenImages.has(listing.id)" class="cover-fallback">{{ listing.resourceType }}</span><span class="type-chip">{{ listing.resourceType || 'Resource' }}</span></div>
              <div class="card-copy"><div class="card-meta"><span>{{ listing.institutionalAccessOnly ? 'Institutional access' : 'Open access' }}</span><span *ngIf="listing.averageRating">★ {{ listing.averageRating | number:'1.1-1' }}</span></div><h3><a class="listing-title" [routerLink]="['/marketplace', listing.id]">{{ listing.title }}</a></h3><p class="description">{{ listing.description }}</p><div class="card-footer"><strong>{{ listing.price === 0 ? 'Free' : ('$' + (listing.price | number:'1.2-2')) }}</strong><a class="details-link" [routerLink]="['/marketplace', listing.id]">View details</a></div></div>
            </article>
          </div>
          <div *ngIf="!loading && !error && !pagedListings.length" class="empty"><h3>No resources match these filters</h3><p>Try another search or clear the filters.</p><button type="button" (click)="clearFilters()">Clear filters</button></div>
          <nav *ngIf="totalPages > 1" class="pagination" aria-label="Marketplace pages"><button type="button" (click)="page = page - 1" [disabled]="page === 1">Previous</button><span>Page {{ page }} of {{ totalPages }}</span><button type="button" (click)="page = page + 1" [disabled]="page === totalPages">Next</button></nav>
        </section>
      </section>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;background:#f7f8fb;color:#1c2432;font-family:Inter,Arial,sans-serif}.marketplace-page{max-width:1320px;margin:auto;padding:0 28px 54px}.topbar{height:76px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e3e7ed}.brand{font-weight:800;font-size:18px;color:#14264a;text-decoration:none}.brand span{color:#59708f;font-weight:500}.top-actions{display:flex;align-items:center;gap:12px}.publish,.details-link{border:0;border-radius:8px;background:#0649bd;color:white;text-decoration:none;font-weight:700;padding:12px 17px}.orders-link{color:#174a9c;text-decoration:none;font-size:13px;font-weight:700}.intro{padding:42px 0 31px}.eyebrow{color:#0750bd;font-size:11px;font-weight:800;letter-spacing:1.5px}.intro h1{margin:8px 0;color:#17223b;font:700 clamp(28px,4vw,40px) Georgia,serif}.intro p:last-child{margin:0;color:#687386}.catalog{display:grid;grid-template-columns:245px minmax(0,1fr);gap:28px;align-items:start}.filters,.listing-card,.empty,.state{border:1px solid #e1e5eb;border-radius:12px;background:white}.filters{padding:20px;position:sticky;top:18px}.filter-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}.filter-heading h2,.results-heading h2{margin:0;font-size:17px}.filter-heading button{border:0;background:none;color:#0750bd;cursor:pointer}.filter-heading button:disabled{color:#a1a8b4;cursor:default}.field-label{display:block;margin:17px 0 7px;color:#566175;font-size:12px;font-weight:700}.input{box-sizing:border-box;width:100%;height:42px;padding:0 11px;border:1px solid #d9dee7;border-radius:7px;background:#fff;color:#202b40;font:inherit;font-size:13px}.results-heading{display:flex;justify-content:space-between;align-items:center;margin:0 0 18px}.results-heading p{margin:5px 0 0;color:#758094;font-size:13px}.listing-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:17px}.listing-card{overflow:hidden;display:flex;flex-direction:column;min-width:0}.cover{height:190px;position:relative;display:grid;place-items:center;background:#e9eff9;overflow:hidden}.cover img{width:100%;height:100%;object-fit:cover}.cover-fallback{color:#607697;font:700 20px Georgia,serif}.type-chip{position:absolute;top:11px;left:11px;padding:6px 9px;border-radius:20px;background:#fff;color:#344764;font-size:10px;font-weight:800}.card-copy{padding:16px;display:flex;flex:1;flex-direction:column}.card-meta{display:flex;justify-content:space-between;gap:8px;color:#63738e;font-size:10px;font-weight:700}.card-copy h3{margin:12px 0 7px;font-size:16px;line-height:1.35}.listing-title{color:inherit;text-decoration:none}.listing-title:hover{text-decoration:underline}.description{display:-webkit-box;min-height:54px;margin:0 0 15px;overflow:hidden;color:#6e7889;font-size:12px;line-height:1.5;-webkit-box-orient:vertical;-webkit-line-clamp:3}.card-footer{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto}.card-footer strong{font-size:16px;color:#172849}.details-link{padding:9px 12px;font-size:11px}.empty,.state{padding:34px;text-align:center;color:#6e7889}.empty h3{margin:0 0 7px;color:#24304a}.empty button,.state button{padding:8px 12px;border:1px solid #cbd4e2;border-radius:7px;background:white;color:#174a9c;cursor:pointer}.error{color:#9b2c2c}.pagination{display:flex;justify-content:center;align-items:center;gap:16px;margin:24px}.pagination button{padding:9px 14px;border:1px solid #d8dee8;border-radius:7px;background:white;color:#24304a;cursor:pointer}.pagination button:disabled{color:#aab1bd;cursor:not-allowed}@media(max-width:1050px){.listing-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:700px){.marketplace-page{padding:0 15px 35px}.topbar{height:62px}.brand{font-size:15px}.publish{padding:10px;font-size:12px}.intro{padding:28px 0 22px}.catalog{grid-template-columns:1fr;gap:16px}.filters{position:static;display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.filter-heading{grid-column:1/-1}.field-label{margin-top:9px}.listing-grid{grid-template-columns:1fr}.cover{height:210px}}
  `]
})
export class MarketplacePageComponent implements OnInit {
  listings: MarketplaceListing[] = [];
  loading = true;
  error = '';
  query = '';
  type = 'All resources';
  access: 'all' | 'institutional' | 'open' = 'all';
  sort: 'recent' | 'price-asc' | 'price-desc' | 'rating' = 'recent';
  page = 1;
  readonly pageSize = 9;
  brokenImages = new Set<string>();

  constructor(readonly auth: AuthService, private readonly marketplace: MarketplaceApiService) {}

  ngOnInit(): void { this.loadListings(); }

  get filteredListings(): MarketplaceListing[] {
    const q = this.query.trim().toLowerCase();
    return this.listings.filter(item => (!q || `${item.title} ${item.description}`.toLowerCase().includes(q))
      && (this.type === 'All resources' || item.resourceType === this.type)
      && (this.access === 'all' || (this.access === 'institutional') === item.institutionalAccessOnly))
      .sort((a, b) => this.sort === 'price-asc' ? a.price - b.price
        : this.sort === 'price-desc' ? b.price - a.price
        : this.sort === 'rating' ? b.averageRating - a.averageRating
        : new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
  }

  get pagedListings(): MarketplaceListing[] { return this.filteredListings.slice((this.page - 1) * this.pageSize, this.page * this.pageSize); }
  get totalPages(): number { return Math.max(1, Math.ceil(this.filteredListings.length / this.pageSize)); }

  loadListings(): void {
    this.loading = true;
    this.error = '';
    this.marketplace.getListings().subscribe({
      next: items => { this.listings = items; this.loading = false; },
      error: () => { this.loading = false; this.error = 'Unable to load marketplace resources.'; }
    });
  }

  clearFilters(): void { this.query = ''; this.type = 'All resources'; this.access = 'all'; this.sort = 'recent'; this.page = 1; }
  resetPage(): void { this.page = 1; }
  imageUrl(item: MarketplaceListing): string { return item.imageUrl?.startsWith('/api/') ? `${environment.apiBaseUrl}${item.imageUrl.slice(4)}` : item.imageUrl || ''; }
}
