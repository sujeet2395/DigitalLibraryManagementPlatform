import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';

@Component({
  standalone: true,
  selector: 'app-admin-page',
  imports: [CommonModule, RouterLink],
  template: `
    <section class="card">
      <h2 class="section-title">Admin Control Panel</h2>
      <p><a routerLink="/admin/book-sharing">Manage Book Sharing pilot and matching rules</a></p>
      <div class="grid grid-2">
        <article class="card" *ngFor="let metric of overviewEntries">
          <h3>{{ metric.key }}</h3>
          <p class="badge">{{ metric.value }}</p>
        </article>
      </div>
    </section>

    <section class="grid grid-2">
      <article class="card">
        <h3>Users</h3>
        <p class="small">{{ users.length }} records</p>
      </article>
      <article class="card">
        <h3>Books</h3>
        <p class="small">{{ books.length }} records</p>
      </article>
      <article class="card">
        <h3>Services</h3>
        <p class="small">{{ services.length }} records</p>
      </article>
      <article class="card">
        <h3>Orders</h3>
        <p class="small">{{ orders.length }} records</p>
      </article>
      <article class="card">
        <h3>Events</h3>
        <p class="small">{{ events.length }} records</p>
      </article>
      <article class="card">
        <h3>Forum Threads</h3>
        <p class="small">{{ forums.length }} records</p>
      </article>
    </section>
  `
})
export class AdminPageComponent implements OnInit {
  overviewEntries: Array<{ key: string; value: number }> = [];

  users: Array<any> = [];
  books: Array<any> = [];
  services: Array<any> = [];
  orders: Array<any> = [];
  events: Array<any> = [];
  forums: Array<any> = [];

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.api.get<any>('/admin/overview').subscribe((result) => {
      this.overviewEntries = Object.keys(result).map((key) => ({ key, value: result[key] }));
    });

    this.api.get<Array<any>>('/admin/users').subscribe((result) => (this.users = result));
    this.api.get<Array<any>>('/admin/books').subscribe((result) => (this.books = result));
    this.api.get<Array<any>>('/admin/services').subscribe((result) => (this.services = result));
    this.api.get<Array<any>>('/admin/orders').subscribe((result) => (this.orders = result));
    this.api.get<Array<any>>('/admin/events').subscribe((result) => (this.events = result));
    this.api.get<Array<any>>('/admin/forums').subscribe((result) => (this.forums = result));
  }
}

