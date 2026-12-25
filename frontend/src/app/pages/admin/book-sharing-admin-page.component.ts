import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';

interface PilotMember {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

interface SharingSettings {
  enabled: boolean;
  valueWarningPercent: number;
  maximumGradeDistance: number;
  members: PilotMember[];
}

interface MatchPreview {
  firstTitle: string;
  secondTitle: string;
  firstGrade: string;
  secondGrade: string;
  firstValue: number;
  secondValue: number;
  difference: number;
  valueWarning: boolean;
  gradeWarning: boolean;
}

@Component({
  standalone: true,
  selector: 'app-book-sharing-admin-page',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <header class="page-header">
      <div>
        <p class="eyebrow">Administration</p>
        <h1>Book Sharing settings</h1>
        <p>Manage pilot access and the exchange comparison warnings.</p>
      </div>
      <a routerLink="/admin">Back to admin</a>
    </header>

    <p *ngIf="loading" role="status" class="notice">Loading settings…</p>
    <p *ngIf="error" role="alert" class="notice error">{{ error }}</p>
    <p *ngIf="message" role="status" class="notice">{{ message }}</p>

    <ng-container *ngIf="settings">
      <section class="panel">
        <div class="section-head">
          <div>
            <h2>Pilot access</h2>
            <p>Only selected accounts can browse offers and join exchanges.</p>
          </div>
          <label class="switch">
            <input type="checkbox" [(ngModel)]="settings.enabled" />
            <span>{{ settings.enabled ? 'Enabled' : 'Disabled' }}</span>
          </label>
        </div>

        <label class="search">Find an account
          <input type="search" [(ngModel)]="query" (ngModelChange)="searchMembers()"
            placeholder="Search by name or email" />
        </label>
        <div class="results" *ngIf="query.trim().length">
          <p *ngIf="searching">Searching accounts…</p>
          <button *ngFor="let candidate of candidates" class="member-option" type="button"
            [disabled]="isSelected(candidate.id)" (click)="addMember(candidate)">
            <span><strong>{{ candidate.fullName }}</strong><small>{{ candidate.email }} · {{ candidate.role }}</small></span>
            <span>{{ isSelected(candidate.id) ? 'Added' : 'Add member' }}</span>
          </button>
          <p *ngIf="!searching && !candidates.length">No accounts found.</p>
        </div>

        <h3>Approved members <span class="count">{{ settings.members.length }}</span></h3>
        <p *ngIf="!settings.members.length" class="empty">No members selected.</p>
        <div class="member-list">
          <article *ngFor="let member of settings.members" class="member-row">
            <span><strong>{{ member.fullName }}</strong><small>{{ member.email }} · {{ member.role }}</small></span>
            <button class="remove" type="button" (click)="removeMember(member.id)" aria-label="Remove {{ member.fullName }}">
              Remove
            </button>
          </article>
        </div>
      </section>

      <section class="panel">
        <h2>Comparison warnings</h2>
        <p>These values flag differences for both members to review. They do not block an exchange.</p>
        <div class="rules-grid">
          <label>Warn when estimated used values differ by more than
            <span class="number-unit"><input type="number" min="0" max="100" step="1"
              [(ngModel)]="settings.valueWarningPercent" /> <span>%</span></span>
          </label>
          <label>Warn when condition grades differ by more than
            <span class="number-unit"><input type="number" min="0" max="3" step="1"
              [(ngModel)]="settings.maximumGradeDistance" /> <span>grade(s)</span></span>
          </label>
        </div>
        <div class="grade-key" aria-label="Condition grade order">
          <span>Acceptable</span><b>→</b><span>Good</span><b>→</b><span>Very good</span><b>→</b><span>Like new</span>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div><h2>Matching examples</h2><p>Preview how the current thresholds label sample copy pairs.</p></div>
          <button class="secondary" type="button" [disabled]="previewLoading" (click)="loadPreview()">
            {{ previewLoading ? 'Updating…' : 'Update preview' }}
          </button>
        </div>
        <div class="preview-grid">
          <article *ngFor="let sample of previews" class="preview-card">
            <h3>{{ sample.firstTitle }} <span aria-label="for">↔</span> {{ sample.secondTitle }}</h3>
            <p>{{ sample.firstGrade.replace('_', ' ') }} · {{ sample.firstValue | currency:'USD' }}
              <span aria-hidden="true">↔</span> {{ sample.secondGrade.replace('_', ' ') }} · {{ sample.secondValue | currency:'USD' }}</p>
            <p>Value difference {{ sample.difference | currency:'USD' }}</p>
            <div class="flags">
              <span [class.warning]="sample.valueWarning" [class.good]="!sample.valueWarning">
                {{ sample.valueWarning ? 'Value warning' : 'Value within range' }}
              </span>
              <span [class.warning]="sample.gradeWarning" [class.good]="!sample.gradeWarning">
                {{ sample.gradeWarning ? 'Condition warning' : 'Condition within range' }}
              </span>
            </div>
          </article>
        </div>
      </section>

      <footer class="save-bar">
        <p *ngIf="settings.enabled && !settings.members.length" class="error">
          Add at least one approved member or disable Book Sharing.
        </p>
        <button type="button" [disabled]="saving || !validSettings" (click)="save()">
          {{ saving ? 'Saving…' : 'Save settings' }}
        </button>
      </footer>
    </ng-container>
  `,
  styles: [`
    :host { display:block; max-width: 1040px; margin: 0 auto; }
    .page-header, .section-head, .member-row, .member-option {
      display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap;
    }
    .page-header { margin: 1.4rem 0; }
    h1, h2, h3 { color:#191c1d; }
    h1 { font-size:clamp(1.8rem, 4vw, 2.5rem); }
    .eyebrow { color:#003fb1; font-size:.8rem; font-weight:700; text-transform:uppercase; }
    p, small { color:#555f6d; }
    .panel { margin:0 0 1rem; padding:clamp(1rem, 3vw, 1.5rem); background:#fff;
      border:1px solid #c3c5d7; border-radius:.8rem; }
    .section-head { margin-bottom:1rem; }
    .section-head p { margin:.4rem 0; }
    .switch, .search, .rules-grid label { display:grid; gap:.5rem; font-weight:650; }
    .switch { display:flex; align-items:center; }
    .switch input { width:1.2rem; height:1.2rem; accent-color:#003fb1; }
    input[type=search], input[type=number] { min-height:2.7rem; padding:.55rem .7rem;
      border:1px solid #737686; border-radius:.45rem; background:#fff; }
    .results { margin:.5rem 0 1rem; border:1px solid #c3c5d7; border-radius:.6rem; overflow:hidden; }
    .member-option { width:100%; padding:.8rem; border:0; border-bottom:1px solid #e1e3e4;
      color:#191c1d; background:#fff; text-align:left; cursor:pointer; }
    .member-option:hover:not(:disabled) { background:#f3f4f5; }
    .member-option:disabled { color:#555f6d; opacity:.7; }
    .member-option > span:first-child, .member-row > span { display:grid; gap:.2rem; }
    small { font-size:.85rem; }
    h3 { margin:1.4rem 0 .7rem; font-size:1rem; }
    .count { color:#003fb1; }
    .member-list { display:grid; }
    .member-row { padding:.8rem 0; border-top:1px solid #e1e3e4; }
    .remove, .secondary { color:#003fb1; background:#fff; border:1px solid #737686; border-radius:.45rem; padding:.55rem .8rem; }
    .rules-grid, .preview-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
    .number-unit { display:flex; align-items:center; gap:.5rem; }
    .number-unit input { width:7rem; }
    .grade-key { display:flex; flex-wrap:wrap; gap:.6rem; align-items:center; margin-top:1rem;
      color:#434654; font-size:.85rem; }
    .preview-card { padding:1rem; border:1px solid #c3c5d7; border-radius:.6rem; }
    .preview-card h3 { margin:.1rem 0 .5rem; }
    .preview-card p { font-size:.9rem; }
    .flags { display:flex; flex-wrap:wrap; gap:.4rem; }
    .flags span { border-radius:999px; padding:.25rem .55rem; font-size:.75rem; font-weight:700; }
    .warning { color:#713a00; background:#fff1db; }
    .good { color:#003dab; background:#e8eefb; }
    .notice { padding:.8rem 1rem; border-radius:.5rem; background:#e8eefb; }
    .error { color:#93000a; background:#ffdad6; padding:.6rem; border-radius:.4rem; }
    .empty { padding:.7rem; background:#f3f4f5; border-radius:.5rem; }
    .save-bar { display:flex; justify-content:flex-end; gap:1rem; align-items:center; padding:1rem 0 2rem; }
    button:not(.secondary):not(.remove):not(.member-option) { color:#fff; background:#003fb1; border:1px solid #003fb1;
      border-radius:.45rem; padding:.7rem 1rem; font-weight:700; cursor:pointer; }
    button:disabled { opacity:.55; cursor:default; }
    :focus-visible { outline:3px solid #1353d8; outline-offset:2px; }
    @media(max-width:700px) { .rules-grid, .preview-grid { grid-template-columns:1fr; } }
  `]
})
export class BookSharingAdminPageComponent implements OnInit {
  settings?: SharingSettings;
  candidates: PilotMember[] = [];
  previews: MatchPreview[] = [];
  query = '';
  loading = true;
  saving = false;
  searching = false;
  previewLoading = false;
  error = '';
  message = '';
  private searchTimer?: ReturnType<typeof setTimeout>;

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.api.get<SharingSettings>('/book-sharing/admin/settings').subscribe({
      next: settings => {
        this.settings = { ...settings, members: [...settings.members] };
        this.loading = false;
        this.loadPreview();
      },
      error: error => this.showError(error)
    });
  }

  get validSettings(): boolean {
    return !!this.settings && (!this.settings.enabled || this.settings.members.length > 0)
      && Number.isInteger(this.settings.valueWarningPercent)
      && this.settings.valueWarningPercent >= 0 && this.settings.valueWarningPercent <= 100
      && Number.isInteger(this.settings.maximumGradeDistance)
      && this.settings.maximumGradeDistance >= 0 && this.settings.maximumGradeDistance <= 3;
  }

  searchMembers(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    const query = this.query.trim();
    if (!query) {
      this.candidates = [];
      return;
    }
    this.searchTimer = setTimeout(() => {
      this.searching = true;
      this.api.get<PilotMember[]>(`/book-sharing/admin/members?q=${encodeURIComponent(query)}`).subscribe({
        next: members => {
          this.candidates = members;
          this.searching = false;
        },
        error: error => {
          this.searching = false;
          this.showError(error);
        }
      });
    }, 250);
  }

  isSelected(id: string): boolean {
    return this.settings?.members.some(member => member.id === id) ?? false;
  }

  addMember(member: PilotMember): void {
    if (this.settings && !this.isSelected(member.id)) {
      this.settings.members = [...this.settings.members, member].sort((a, b) => a.fullName.localeCompare(b.fullName));
    }
  }

  removeMember(id: string): void {
    if (this.settings) this.settings.members = this.settings.members.filter(member => member.id !== id);
  }

  loadPreview(): void {
    if (!this.settings) return;
    this.previewLoading = true;
    const query = `valueWarningPercent=${this.settings.valueWarningPercent}&maximumGradeDistance=${this.settings.maximumGradeDistance}`;
    this.api.get<MatchPreview[]>(`/book-sharing/admin/matching-preview?${query}`).subscribe({
      next: previews => {
        this.previews = previews;
        this.previewLoading = false;
      },
      error: error => {
        this.previewLoading = false;
        this.showError(error);
      }
    });
  }

  save(): void {
    if (!this.settings || !this.validSettings || this.saving) return;
    this.saving = true;
    this.error = '';
    this.message = '';
    this.api.put<SharingSettings>('/book-sharing/admin/settings', {
      enabled: this.settings.enabled,
      valueWarningPercent: this.settings.valueWarningPercent,
      maximumGradeDistance: this.settings.maximumGradeDistance,
      memberIds: this.settings.members.map(member => member.id)
    }).subscribe({
      next: settings => {
        this.settings = { ...settings, members: [...settings.members] };
        this.saving = false;
        this.message = 'Book Sharing settings saved.';
        this.loadPreview();
      },
      error: error => {
        this.saving = false;
        this.showError(error);
      }
    });
  }

  private showError(error: HttpErrorResponse): void {
    this.loading = false;
    this.error = error.error?.message ?? 'Could not load Book Sharing settings.';
  }
}
