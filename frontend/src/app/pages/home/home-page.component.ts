import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  standalone: true,
  selector: 'app-home-page',
  imports: [CommonModule],
  template: `
    <section class="hero card">
      <span class="badge">Scalable Architecture</span>
      <h2>Digital Library + Educational Marketplace + Community Platform</h2>
      <p>
        This starter includes library management, marketplace, event registration, forum collaboration,
        paid memberships, analytics, and admin controls.
      </p>
    </section>

    <section class="grid grid-2">
      <article class="card" *ngFor="let item of modules">
        <h3>{{ item.title }}</h3>
        <p class="small">{{ item.description }}</p>
      </article>
    </section>
  `,
  styles: [
    `
      .hero {
        margin-bottom: 1rem;
        padding: 1.2rem;
      }

      .hero h2 {
        margin: 0.5rem 0;
      }

      .hero p {
        max-width: 760px;
      }
    `
  ]
})
export class HomePageComponent {
  modules = [
    { title: 'Digital Library', description: 'Catalog, search, borrowing and reservations with inventory tracking.' },
    { title: 'Educational Marketplace', description: 'Service listings, purchases, reviews and ratings.' },
    { title: 'Event Platform', description: 'Webinars/workshops with capacity and ticket workflows.' },
    { title: 'Community Forum', description: 'Discussion threads, replies and moderation tools.' },
    { title: 'Membership Plans', description: 'Create and assign paid plans to users.' },
    { title: 'Admin and Analytics', description: 'Operational overview and event-driven performance metrics.' }
  ];
}

