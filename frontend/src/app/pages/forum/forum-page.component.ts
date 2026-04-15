import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../core/api.service';

@Component({
  standalone: true,
  selector: 'app-forum-page',
  imports: [CommonModule, FormsModule],
  template: `
    <section class="grid grid-2">
      <article class="card">
        <h2 class="section-title">Create Thread</h2>
        <div class="form-row">
          <input [(ngModel)]="thread.userId" placeholder="User ID" />
          <input [(ngModel)]="thread.title" placeholder="Thread title" />
          <textarea [(ngModel)]="thread.content" placeholder="Thread content"></textarea>
          <button (click)="createThread()">Post Thread</button>
        </div>
      </article>

      <article class="card">
        <h2 class="section-title">Add Reply</h2>
        <div class="form-row">
          <select [(ngModel)]="selectedThreadId">
            <option *ngFor="let item of threads" [ngValue]="item.id">{{ item.title }}</option>
          </select>
          <input [(ngModel)]="reply.userId" placeholder="User ID" />
          <textarea [(ngModel)]="reply.content" placeholder="Reply text"></textarea>
          <button (click)="addReply()">Reply</button>
        </div>
      </article>
    </section>

    <section class="card">
      <h2 class="section-title">Community Threads</h2>
      <div class="grid">
        <article class="card" *ngFor="let item of threads">
          <h3>{{ item.title }}</h3>
          <p>{{ item.content }}</p>
          <p class="small">Status: {{ item.status }} | {{ item.createdAt | date:'medium' }}</p>
        </article>
      </div>
    </section>
  `
})
export class ForumPageComponent implements OnInit {
  threads: Array<any> = [];
  selectedThreadId = '';

  thread = {
    userId: '',
    title: 'How to optimize PostgreSQL for high read workloads?',
    content: 'Share best indexing and caching strategies for scale.'
  };

  reply = {
    userId: '',
    content: 'Use query plans plus Redis caching for hot paths.'
  };

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.loadThreads();
  }

  createThread(): void {
    this.api.post('/forum/threads', this.thread).subscribe({
      next: () => this.loadThreads(),
      error: () => undefined
    });
  }

  addReply(): void {
    if (!this.selectedThreadId) {
      return;
    }
    this.api.post(`/forum/threads/${this.selectedThreadId}/replies`, this.reply).subscribe();
  }

  private loadThreads(): void {
    this.api.get<Array<any>>('/forum/threads').subscribe((result) => {
      this.threads = result;
      if (result.length > 0) {
        this.selectedThreadId = result[0].id;
      }
    });
  }
}

