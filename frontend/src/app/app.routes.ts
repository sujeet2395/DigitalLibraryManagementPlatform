import { Routes } from '@angular/router';

import { HomePageComponent } from './pages/home/home-page.component';
import { AuthPageComponent } from './pages/auth/auth-page.component';
import { LibraryPageComponent } from './pages/library/library-page.component';
import { MarketplacePageComponent } from './pages/marketplace/marketplace-page.component';
import { EventsPageComponent } from './pages/events/events-page.component';
import { ForumPageComponent } from './pages/forum/forum-page.component';
import { AnalyticsPageComponent } from './pages/analytics/analytics-page.component';
import { AdminPageComponent } from './pages/admin/admin-page.component';

export const appRoutes: Routes = [
  { path: '', component: HomePageComponent },
  { path: 'auth', component: AuthPageComponent },
  { path: 'library', component: LibraryPageComponent },
  { path: 'marketplace', component: MarketplacePageComponent },
  { path: 'events', component: EventsPageComponent },
  { path: 'forum', component: ForumPageComponent },
  { path: 'analytics', component: AnalyticsPageComponent },
  { path: 'admin', component: AdminPageComponent },
  { path: '**', redirectTo: '' }
];

