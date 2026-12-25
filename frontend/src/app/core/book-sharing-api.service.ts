import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { ApiService } from './api.service';

export const bookGrades = [
  { value: 'LIKE_NEW', label: 'Like new', description: 'Clean and unmarked, with virtually no wear.' },
  { value: 'VERY_GOOD', label: 'Very good', description: 'Light wear, with an intact binding and pages.' },
  { value: 'GOOD', label: 'Good', description: 'Visible wear or markings. All pages are present and readable.' },
  { value: 'ACCEPTABLE', label: 'Acceptable', description: 'Heavy wear or markings. All pages are present and readable.' }
] as const;

export type BookGrade = typeof bookGrades[number]['value'];
export type OfferStatus = 'AVAILABLE' | 'HELD' | 'EXCHANGED' | 'WITHDRAWN';
export type ExchangeStatus = 'PROPOSED' | 'AGREED' | 'SCHEDULED' | 'DISPUTED' | 'COMPLETED'
  | 'CANCELLED' | 'EXPIRED' | 'STAFF_RESOLVED';
export type ExchangeAction = 'accept' | 'counter' | 'cancel' | 'proposePickup' | 'approvePickup' | 'report' | 'confirm';
export type Problem = 'NO_SHOW' | 'CONDITION_MISMATCH' | 'OTHER' | 'CONFIRMATION_TIMEOUT';

export interface OfferInput {
  title: string;
  author: string;
  isbn: string;
  edition: string;
  grade: BookGrade;
  damageNotes: string;
  declaredValue: number | null;
  pickupArea: string;
}

export interface SharedOffer extends Omit<OfferInput, 'declaredValue'> {
  id: string;
  mine: boolean;
  declaredValue: number;
  hasPhoto: boolean;
  status: OfferStatus;
}

export interface CopyComparison {
  difference: number;
  valueWarning: boolean;
  gradeWarning: boolean;
  valueWarningPercent: number;
  currency: string;
}

export interface ExchangeSummary {
  id: string;
  offeredTitle: string;
  requestedTitle: string;
  status: ExchangeStatus;
  incoming: boolean;
  updatedAt: string;
}

export interface BookExchange {
  id: string;
  offeredCopy: SharedOffer;
  requestedCopy: SharedOffer;
  status: ExchangeStatus;
  incoming: boolean;
  otherMemberName: string | null;
  termsVersion: number;
  myAcceptedAt: string | null;
  otherAcceptedAt: string | null;
  comparison: CopyComparison;
  pickup: { place: string; at: string; zone: string; proposedByMe: boolean; version: number } | null;
  pickupVersion: number;
  myConfirmedAt: string | null;
  otherConfirmedAt: string | null;
  problem: Problem | null;
  problemNotes: string | null;
  resolution: string | null;
  deadline: string | null;
  updatedAt: string;
  actions: ExchangeAction[];
}

export interface SharingReport {
  id: string;
  offeredTitle: string;
  requestedTitle: string;
  problem: Problem;
  notes: string | null;
  hasConfirmation: boolean;
  updatedAt: string;
}

export interface MatchingRules {
  enabled: boolean;
  valueWarningPercent: number;
  maximumGradeDistance: number;
}

@Injectable({ providedIn: 'root' })
export class BookSharingApi {
  private readonly path = '/book-sharing';

  constructor(private readonly api: ApiService, private readonly http: HttpClient) {}

  offers(mine = false) {
    return this.api.get<SharedOffer[]>(this.path + '/offers' + (mine ? '?mine=true' : ''));
  }

  matchingRules() {
    return this.api.get<MatchingRules>(this.path + '/matching-rules');
  }

  offer(id: string) {
    return this.api.get<SharedOffer>(`${this.path}/offers/${id}`);
  }

  createOffer(offer: OfferInput, photo: File | null) {
    const body = new FormData();
    body.append('offer', new Blob([JSON.stringify(offer)], { type: 'application/json' }));
    if (photo) body.append('photo', photo);
    return this.api.post<SharedOffer>(this.path + '/offers', body);
  }

  photo(id: string, exchangeId?: string) {
    const url = `${environment.apiBaseUrl}${this.path}/offers/${id}/photo`;
    return this.http.get(url, { responseType: 'blob', params: exchangeId ? { exchangeId } : {} });
  }

  withdraw(id: string) {
    return this.api.post<SharedOffer>(`${this.path}/offers/${id}/withdraw`, {});
  }

  exchanges() {
    return this.api.get<ExchangeSummary[]>(this.path + '/exchanges');
  }

  exchange(id: string) {
    return this.api.get<BookExchange>(`${this.path}/exchanges/${id}`);
  }

  propose(offeredCopyId: string, requestedCopyId: string) {
    return this.api.post<BookExchange>(this.path + '/exchanges', { offeredCopyId, requestedCopyId });
  }

  updateExchange(id: string, action: string, input: object = {}) {
    return this.api.post<BookExchange>(`${this.path}/exchanges/${id}/${action}`, input);
  }

  reports() {
    return this.api.get<SharingReport[]>(this.path + '/reports');
  }

  resolve(id: string, exchanged: boolean, reason: string) {
    return this.api.post<void>(`${this.path}/reports/${id}/resolve`, { exchanged, reason });
  }
}
