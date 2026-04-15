import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';

@Component({
  standalone: true,
  selector: 'app-events-page',
  imports: [CommonModule, FormsModule],
  template: `
    <section class="grid grid-2">
      <article class="card">
        <h2 class="section-title">Create Webinar / Workshop</h2>
        <div class="form-row">
          <input [(ngModel)]="event.organizerId" placeholder="Organizer ID" />
          <input [(ngModel)]="event.title" placeholder="Event title" />
          <textarea [(ngModel)]="event.description" placeholder="Description"></textarea>
          <input [(ngModel)]="event.eventDate" type="datetime-local" />
          <input [(ngModel)]="event.capacity" type="number" placeholder="Capacity" />
          <input [(ngModel)]="event.ticketPrice" type="number" placeholder="Ticket Price" />
          <select [(ngModel)]="event.eventType">
            <option>WEBINAR</option>
            <option>WORKSHOP</option>
          </select>
          <button (click)="createEvent()">Create Event</button>
        </div>
      </article>

      <article class="card">
        <h2 class="section-title">Register Participant</h2>
        <div class="form-row">
          <input [(ngModel)]="registration.userId" placeholder="User ID" />
          <select [(ngModel)]="registration.eventId">
            <option *ngFor="let item of events" [ngValue]="item.id">{{ item.title }}</option>
          </select>
          <button (click)="register()">Register</button>
        </div>
      </article>
    </section>

    <section class="card">
      <h2 class="section-title">Live Events</h2>
      <div class="grid grid-2">
        <article class="card" *ngFor="let item of events">
          <h3>{{ item.title }}</h3>
          <p>{{ item.description }}</p>
          <p class="small">{{ item.eventType }} | {{ item.eventDate | date:'medium' }}</p>
          <p class="small">{{ item.registeredCount }} / {{ item.capacity }} registered</p>
          <span class="badge">Ticket: {{ item.ticketPrice }}</span>
        </article>
      </div>
    </section>
  `
})
export class EventsPageComponent implements OnInit {
  events: Array<any> = [];

  event = {
    organizerId: '',
    title: 'Microservices Architecture Live Workshop',
    description: 'Hands-on event on distributed architecture and observability.',
    eventDate: '',
    capacity: 500,
    ticketPrice: 49,
    eventType: 'WORKSHOP'
  };

  registration = {
    userId: '',
    eventId: ''
  };

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    const futureDate = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
    this.event.eventDate = futureDate;
    this.loadEvents();
  }

  createEvent(): void {
    const payload = {
      ...this.event,
      eventDate: new Date(this.event.eventDate).toISOString()
    };
    this.api.post('/events', payload).subscribe({
      next: () => this.loadEvents(),
      error: () => undefined
    });
  }

  register(): void {
    this.api.post('/events/register', this.registration).subscribe({
      next: () => this.loadEvents(),
      error: () => undefined
    });
  }

  private loadEvents(): void {
    this.api.get<Array<any>>('/events').subscribe((result) => {
      this.events = result;
      if (result.length > 0) {
        this.registration.eventId = result[0].id;
      }
    });
  }
}

