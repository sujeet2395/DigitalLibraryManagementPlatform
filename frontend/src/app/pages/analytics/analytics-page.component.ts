import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';

import { ApiService } from '../../core/api.service';

@Component({
  standalone: true,
  selector: 'app-analytics-page',
  imports: [CommonModule],
  template: `
    <section class="grid grid-2">
      <article class="card" *ngFor="let stat of summaryCards">
        <h3>{{ stat.label }}</h3>
        <p class="badge">{{ stat.value }}</p>
      </article>
    </section>

    <section class="card">
      <h2 class="section-title">Real-time Event Metrics</h2>
      <div class="grid grid-2">
        <article class="card" *ngFor="let item of eventMetrics">
          <h3>{{ item.eventType }}</h3>
          <p class="small">Count: {{ item.totalCount }}</p>
          <p class="small">Updated: {{ item.lastUpdatedAt | date:'medium' }}</p>
        </article>
      </div>
    </section>
  `
})
export class AnalyticsPageComponent implements OnInit {
  summaryCards = [
    { label: 'Library Usage', value: 0 },
    { label: 'Marketplace Revenue', value: 0 },
    { label: 'Event Participation', value: 0 },
    { label: 'Tracked Event Types', value: 0 }
  ];

  eventMetrics: Array<any> = [];

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.api.get<any>('/analytics/dashboard').subscribe((dashboard) => {
      this.summaryCards = [
        { label: 'Library Usage', value: dashboard.libraryUsage ?? 0 },
        { label: 'Marketplace Revenue', value: dashboard.marketplaceRevenue ?? 0 },
        { label: 'Event Participation', value: dashboard.eventParticipation ?? 0 },
        { label: 'Tracked Event Types', value: dashboard.trackedEventTypes ?? 0 }
      ];
    });

    this.api.get<Array<any>>('/analytics/events').subscribe((events) => {
      this.eventMetrics = events;
    });
  }
}

