import { Routes } from '@angular/router';

import { HomePageComponent } from './pages/home/home-page.component';
import { AuthPageComponent } from './pages/auth/auth-page.component';
import { LibraryCatalogPageComponent } from './pages/library/library-catalog-page.component';
import { LibraryBookDetailPageComponent } from './pages/library/library-book-detail-page.component';
import { LibraryBorrowingsPageComponent } from './pages/library/library-borrowings-page.component';
import { MarketplacePageComponent } from './pages/marketplace/marketplace-page.component';
import { CreateListingPageComponent } from './pages/marketplace/create-listing-page.component';
import { MarketplaceListingDetailPageComponent } from './pages/marketplace/marketplace-listing-detail-page.component';
import { MarketplaceCheckoutPageComponent } from './pages/marketplace/marketplace-checkout-page.component';
import { MarketplaceOrdersPageComponent } from './pages/marketplace/marketplace-orders-page.component';
import { MarketplaceOrderConfirmationPageComponent } from './pages/marketplace/marketplace-order-confirmation-page.component';
import { EventsPageComponent } from './pages/events/events-page.component';
import { ForumPageComponent } from './pages/forum/forum-page.component';
import { AnalyticsPageComponent } from './pages/analytics/analytics-page.component';
import { AdminPageComponent } from './pages/admin/admin-page.component';
import { BookSharingPageComponent } from './pages/book-sharing/book-sharing-page.component';
import { BookSharingAdminPageComponent } from './pages/admin/book-sharing-admin-page.component';

export const appRoutes: Routes = [
  { path: '', component: HomePageComponent },
  { path: 'auth', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: AuthPageComponent },
  { path: 'register', component: AuthPageComponent },
  { path: 'library', component: LibraryCatalogPageComponent },
  { path: 'library/borrowings', component: LibraryBorrowingsPageComponent },
  { path: 'library/:bookId', component: LibraryBookDetailPageComponent },
  { path: 'book-sharing', component: BookSharingPageComponent, data: { page: 'browse' } },
  { path: 'book-sharing/my-offers', component: BookSharingPageComponent, data: { page: 'offers' } },
  { path: 'book-sharing/new', component: BookSharingPageComponent, data: { page: 'new' } },
  { path: 'book-sharing/copies/:id', component: BookSharingPageComponent, data: { page: 'copy' } },
  { path: 'book-sharing/exchanges', component: BookSharingPageComponent, data: { page: 'exchanges' } },
  { path: 'book-sharing/exchanges/:id', component: BookSharingPageComponent, data: { page: 'exchange' } },
  { path: 'book-sharing/reports', component: BookSharingPageComponent, data: { page: 'reports' } },
  { path: 'marketplace/listings/new', component: CreateListingPageComponent },
  { path: 'marketplace/orders/:orderId/confirmation', component: MarketplaceOrderConfirmationPageComponent },
  { path: 'marketplace/orders', component: MarketplaceOrdersPageComponent },
  { path: 'marketplace/checkout/:listingId', component: MarketplaceCheckoutPageComponent },
  { path: 'marketplace/:listingId', component: MarketplaceListingDetailPageComponent },
  { path: 'marketplace', component: MarketplacePageComponent },
  { path: 'events', component: EventsPageComponent },
  { path: 'forum', component: ForumPageComponent },
  { path: 'analytics', component: AnalyticsPageComponent },
  { path: 'admin', component: AdminPageComponent },
  { path: 'admin/book-sharing', component: BookSharingAdminPageComponent },
  { path: '**', redirectTo: '' }
];

