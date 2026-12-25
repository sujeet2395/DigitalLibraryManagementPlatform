import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { BookSharingApi } from '../../core/book-sharing-api.service';

@Component({
  standalone: true,
  selector: 'app-shared-book-photo',
  imports: [CommonModule],
  template: `
    <img *ngIf="url; else fallback" [src]="url" [alt]="'Photo of ' + title" />
    <ng-template #fallback><span aria-hidden="true">{{ title.charAt(0) }}</span></ng-template>
  `,
  styles: [`
    :host { display: grid; place-items: center; height: 100%; min-height: 100px; overflow: hidden;
      background: #e8eefb; color: #003fb1; }
    img { display: block; width: 100%; height: 100%; object-fit: contain; }
    span { font-size: 3rem; font-weight: 700; }
  `]
})
export class SharedBookPhotoComponent implements OnChanges, OnDestroy {
  @Input() offerId = '';
  @Input() title = '';
  @Input() hasPhoto = false;
  @Input() exchangeId?: string;
  url = '';
  private request?: Subscription;

  constructor(private readonly api: BookSharingApi) {}

  ngOnChanges(): void {
    this.ngOnDestroy();
    if (this.hasPhoto) {
      this.request = this.api.photo(this.offerId, this.exchangeId).subscribe({
        next: blob => this.url = URL.createObjectURL(blob),
        error: () => { this.url = ''; }
      });
    }
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = '';
  }
}
