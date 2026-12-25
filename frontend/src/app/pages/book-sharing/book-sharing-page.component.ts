import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Observable, Subscription, forkJoin, interval } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import {
  BookExchange, BookGrade, BookSharingApi, CopyComparison, ExchangeAction, ExchangeSummary, OfferInput,
  MatchingRules, Problem, SharedOffer, SharingReport, bookGrades
} from '../../core/book-sharing-api.service';
import { SharedBookPhotoComponent } from './shared-book-photo.component';

type Page = 'browse' | 'offers' | 'new' | 'copy' | 'exchanges' | 'exchange' | 'reports';
type Editor = '' | 'counter' | 'pickup' | 'report';

const headings: Record<Page, string> = {
  browse: 'Browse shared books', offers: 'My offers', new: 'Offer a book', copy: 'Copy details',
  exchanges: 'My exchanges', exchange: 'Exchange details', reports: 'Exchange reports'
};

@Component({
  standalone: true,
  selector: 'app-book-sharing-page',
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive, SharedBookPhotoComponent],
  templateUrl: './book-sharing-page.component.html',
  styleUrls: ['./book-sharing-page.component.css']
})
export class BookSharingPageComponent implements OnInit, OnDestroy {
  page: Page = 'browse';
  readonly grades = bookGrades;
  readonly localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  offers: SharedOffer[] = [];
  myOffers: SharedOffer[] = [];
  copy?: SharedOffer;
  exchanges: ExchangeSummary[] = [];
  exchange?: BookExchange;
  reports: SharingReport[] = [];
  matchingRules?: MatchingRules;
  query = '';
  filterGrade = '';
  filterArea = '';
  selectedId = '';
  editor: Editor = '';
  place = '';
  localDate = '';
  problem: Problem = 'CONDITION_MISMATCH';
  notes = '';
  reason = '';
  reportId = '';
  reportOutcome = 'release';
  offerForm: OfferInput = {
    title: '', author: '', isbn: '', edition: '', grade: 'GOOD', damageNotes: '', declaredValue: null, pickupArea: ''
  };
  photo: File | null = null;
  loading = true;
  hasAccess = true;
  pending = false;
  error = '';
  notice = '';
  readonly statusNames: Record<string, string> = {
    AVAILABLE: 'Available', HELD: 'Held for exchange', EXCHANGED: 'Exchanged', WITHDRAWN: 'Withdrawn',
    PROPOSED: 'Awaiting agreement', AGREED: 'Coordinate pickup', SCHEDULED: 'Pickup scheduled',
    DISPUTED: 'Under review', COMPLETED: 'Complete', CANCELLED: 'Closed', EXPIRED: 'Expired',
    STAFF_RESOLVED: 'Resolved by staff', NO_SHOW: 'No-show', CONDITION_MISMATCH: 'Condition mismatch',
    OTHER: 'Other problem', CONFIRMATION_TIMEOUT: 'Confirmation timed out'
  };
  private id = '';
  private readonly subscriptions = new Subscription();

  constructor(
    private readonly api: BookSharingApi,
    private readonly auth: AuthService,
    private readonly route: ActivatedRoute,
    readonly router: Router
  ) {}

  ngOnInit(): void {
    this.page = this.route.snapshot.data['page'];
    if (this.signedIn && this.page !== 'reports') {
      this.subscriptions.add(this.api.matchingRules().subscribe({
        next: rules => this.matchingRules = rules,
        error: (error: HttpErrorResponse) => {
          if (error.status === 403) this.hasAccess = false;
        }
      }));
    }
    this.subscriptions.add(this.route.paramMap.subscribe(params => {
      this.id = params.get('id') ?? '';
      this.copy = undefined;
      this.exchange = undefined;
      this.editor = '';
      this.refresh();
    }));
    if (this.page === 'exchange') {
      this.subscriptions.add(interval(15_000).subscribe(() => {
        if (this.exchange && !this.pending && !this.editor) this.refresh(false, true);
      }));
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  get heading(): string {
    return this.copy?.title ?? (this.exchange?.status === 'COMPLETED' ? 'Exchange complete' : headings[this.page]);
  }

  get signedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  get isAdmin(): boolean {
    return this.auth.getUser()?.role === 'ADMIN';
  }

  get filteredOffers(): SharedOffer[] {
    const query = this.query.trim().toLowerCase();
    const area = this.filterArea.trim().toLowerCase();
    return this.offers.filter(offer =>
      (!query || [offer.title, offer.author, offer.isbn].some(part => part?.toLowerCase().includes(query))) &&
      (!this.filterGrade || offer.grade === this.filterGrade) &&
      (!area || offer.pickupArea.toLowerCase().includes(area))
    );
  }

  get availableCopies(): SharedOffer[] {
    const current = this.exchange?.incoming ? this.exchange.requestedCopy.id : this.exchange?.offeredCopy.id;
    return this.myOffers.filter(offer => offer.status === 'AVAILABLE' && offer.id !== current);
  }

  get selectedCopy(): SharedOffer | undefined {
    return this.availableCopies.find(offer => offer.id === this.selectedId);
  }

  get counterpartyCopy(): SharedOffer | undefined {
    if (!this.exchange) return this.copy;
    return this.exchange.incoming ? this.exchange.offeredCopy : this.exchange.requestedCopy;
  }

  get proposedComparison(): CopyComparison | undefined {
    const offered = this.selectedCopy;
    const requested = this.counterpartyCopy;
    if (!offered || !requested) return undefined;
    const left = Math.round(offered.declaredValue * 100);
    const right = Math.round(requested.declaredValue * 100);
    const difference = Math.abs(left - right);
    return {
      difference: difference / 100,
      valueWarning: difference * 100 > Math.max(left, right) * (this.matchingRules?.valueWarningPercent ?? 20),
      gradeWarning: Math.abs(this.grades.findIndex(grade => grade.value === offered.grade)
        - this.grades.findIndex(grade => grade.value === requested.grade))
        > (this.matchingRules?.maximumGradeDistance ?? 1),
      valueWarningPercent: this.matchingRules?.valueWarningPercent ?? 20,
      currency: 'USD'
    };
  }

  get noShowAvailable(): boolean {
    return this.exchange?.status === 'SCHEDULED' && !!this.exchange.pickup
      && Date.parse(this.exchange.pickup.at) <= Date.now();
  }

  gradeLabel(grade: BookGrade): string {
    return this.grades.find(item => item.value === grade)?.label ?? grade;
  }

  can(action: ExchangeAction): boolean {
    return this.exchange?.actions.includes(action) ?? false;
  }

  pickupTime(pickup: NonNullable<BookExchange['pickup']>): string {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: pickup.zone, year: 'numeric', month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
    }).format(new Date(pickup.at));
  }

  refresh(clearError = true, quiet = false): void {
    if (clearError) this.error = '';
    if (!this.signedIn) {
      this.loading = false;
      return;
    }
    if (!quiet) this.loading = true;
    switch (this.page) {
      case 'browse': this.load(this.api.offers(), offers => this.offers = offers); break;
      case 'offers': this.load(this.api.offers(true), offers => this.offers = offers); break;
      case 'new': this.load(this.api.offers(true), () => {}); break;
      case 'copy':
        this.load(forkJoin({ copy: this.api.offer(this.id), mine: this.api.offers(true) }), result => {
          this.copy = result.copy;
          this.myOffers = result.mine;
        });
        break;
      case 'exchanges': this.load(this.api.exchanges(), entries => this.exchanges = entries); break;
      case 'exchange':
        this.load(this.api.exchange(this.id), exchange => {
          if (!quiet || !this.exchange || Date.parse(exchange.updatedAt) >= Date.parse(this.exchange.updatedAt)) {
            this.exchange = exchange;
          }
        }, quiet);
        break;
      case 'reports': this.load(this.api.reports(), reports => this.reports = reports); break;
    }
  }

  choosePhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0) ?? null;
    this.error = '';
    if (file && (file.size > 1_000_000 || !['image/jpeg', 'image/png'].includes(file.type))) {
      input.value = '';
      this.photo = null;
      this.error = 'Choose a JPEG or PNG photo up to 1 MB.';
      return;
    }
    this.photo = file;
  }

  publish(): void {
    this.mutate(this.api.createOffer(this.offerForm, this.photo), () => {
      void this.router.navigate(['/book-sharing/my-offers']);
    });
  }

  withdraw(offer: SharedOffer): void {
    this.mutate(this.api.withdraw(offer.id), withdrawn => {
      this.offers = this.offers.map(item => item.id === withdrawn.id ? withdrawn : item);
      if (this.copy?.id === withdrawn.id) this.copy = withdrawn;
      this.notice = 'Offer withdrawn.';
    });
  }

  propose(): void {
    if (this.selectedCopy && this.copy) {
      this.mutate(this.api.propose(this.selectedId, this.copy.id), exchange => {
        void this.router.navigate(['/book-sharing/exchanges', exchange.id]);
      });
    }
  }

  openEditor(editor: Editor): void {
    this.editor = editor;
    this.selectedId = '';
    if (editor === 'counter') {
      this.load(this.api.offers(true), offers => this.myOffers = offers);
    } else if (editor === 'report') {
      this.problem = 'CONDITION_MISMATCH';
      this.notes = '';
    }
  }

  savePickup(): void {
    if (!this.exchange || !this.localDate) return;
    const at = new Date(this.localDate);
    if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) {
      this.error = 'Choose a future pickup time.';
      return;
    }
    this.act('pickup', {
      place: this.place, at: at.toISOString(), zone: this.localZone, pickupVersion: this.exchange.pickupVersion
    });
  }

  act(action: string, input: object = {}): void {
    if (!this.exchange) return;
    this.mutate(this.api.updateExchange(this.exchange.id, action, input), exchange => {
      this.exchange = exchange;
      this.editor = '';
      if (action === 'confirm' && exchange.status !== 'COMPLETED') {
        this.notice = 'Your handoff confirmation was recorded.';
      }
    });
  }

  resolve(): void {
    this.mutate(this.api.resolve(this.reportId, this.reportOutcome === 'exchanged', this.reason), () => {
      this.reports = this.reports.filter(report => report.id !== this.reportId);
      this.reportId = '';
      this.reason = '';
      this.notice = 'Report resolved.';
    });
  }

  private load<T>(request: Observable<T>, apply: (result: T) => void, quiet = false): void {
    const id = this.id;
    this.subscriptions.add(request.subscribe({
      next: result => {
        if (id !== this.id || (quiet && this.pending)) return;
        apply(result);
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        if (id === this.id && !quiet) {
          this.loading = false;
          this.showError(error);
        }
      }
    }));
  }

  private mutate<T>(request: Observable<T>, apply: (result: T) => void): void {
    if (this.pending) return;
    this.pending = true;
    this.error = '';
    this.notice = '';
    this.subscriptions.add(request.subscribe({
      next: result => {
        this.pending = false;
        apply(result);
      },
      error: (error: HttpErrorResponse) => {
        this.pending = false;
        this.showError(error);
        if (error.status === 409) {
          this.editor = '';
          this.refresh(false);
        }
      }
    }));
  }

  private showError(error: HttpErrorResponse): void {
    this.error = error.error?.message ?? 'Could not load Book Sharing. Try again.';
    if (error.status === 401) this.auth.logout();
    if (error.status === 403) this.hasAccess = false;
  }
}
