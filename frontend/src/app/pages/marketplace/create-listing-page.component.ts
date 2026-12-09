import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { CreateMarketplaceListing, MarketplaceApiService } from '../../core/marketplace-api.service';

@Component({
  standalone: true,
  selector: 'app-create-listing-page',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="page">
      <header class="topbar"><a routerLink="/marketplace" class="brand">ScholarArchive <span>Marketplace</span></a><a routerLink="/marketplace" class="back">← Back to catalogue</a></header>
      <nav class="breadcrumbs"><a routerLink="/marketplace">Marketplace</a><span>/</span><span>Create listing</span></nav>
      <div class="page-heading"><div><p class="eyebrow">CATALOG MANAGER</p><h1>Publish a resource</h1><p>Share academic resources with researchers and learners.</p></div><span class="step">NEW LISTING</span></div>

      <form #listingForm="ngForm" (ngSubmit)="save('PUBLISHED')" novalidate>
        <section class="form-section"><div class="section-title"><span class="section-icon">i</span><div><h2>Basic information</h2><p>Give your resource a clear title and type.</p></div></div>
          <div class="two-col"><label>Listing title <span class="required">*</span><input name="title" [(ngModel)]="listing.title" required maxlength="180" placeholder="e.g., Quantum Mechanics Lecture Series" /><small>Give your resource a clear academic title.</small></label>
            <label>Resource type <span class="required">*</span><select name="resourceType" [(ngModel)]="listing.resourceType" required><option value="" disabled>Select a type</option><option>E-book</option><option>Dataset</option><option>Research Paper</option><option>Video Course</option><option>Archive Collection</option></select></label></div>
        </section>

        <section class="form-section"><div class="section-title"><span class="section-icon">¶</span><div><h2>Resource description</h2><p>Help people understand the value of your resource.</p></div></div>
          <label>Detailed abstract or summary <span class="required">*</span><textarea name="description" [(ngModel)]="listing.description" required maxlength="2000" rows="6" placeholder="Describe the resource, methodology, key findings, or learning objectives…"></textarea><small class="character-count">{{ listing.description.length }} / 2,000 characters</small></label>
        </section>

        <section class="form-section"><div class="section-title"><span class="section-icon">$</span><div><h2>Pricing &amp; terms</h2><p>Set a standard license price and access level.</p></div></div>
          <div class="two-col align-end"><label>Standard license price (USD) <span class="required">*</span><div class="price-input"><span>$</span><input name="price" [(ngModel)]="listing.price" required type="number" min="0" step="0.01" placeholder="0.00" /></div><small>Enter 0 for a free resource.</small></label>
            <label class="toggle-row"><span><strong>Institutional access only</strong><small>Limit access to eligible institutions.</small></span><input type="checkbox" name="institutionalAccessOnly" [(ngModel)]="listing.institutionalAccessOnly" /></label></div>
        </section>

        <section class="form-section"><div class="section-title"><span class="section-icon">↑</span><div><h2>Media &amp; assets</h2><p>Add a cover image or a PDF preview (maximum 50 MB).</p></div></div>
          <label class="dropzone" for="asset-file"><span class="upload-icon">↑</span><strong>{{ selectedFile?.name || 'Choose a file or drag it here' }}</strong><span>JPG, PNG, WebP, or PDF · maximum 50 MB</span><input id="asset-file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" (change)="selectFile($event)" /></label>
          <div class="upload-error" *ngIf="fileError" role="alert">{{ fileError }}</div>
          <div class="asset-preview" *ngIf="selectedFile"><img *ngIf="previewUrl && selectedFile.type.startsWith('image/')" [src]="previewUrl" [alt]="selectedFile.name" /><span>{{ selectedFile.name }} · {{ selectedFile.size / 1048576 | number:'1.1-1' }} MB</span><button type="button" (click)="removeFile()" aria-label="Remove selected file">Remove</button></div>
        </section>

        <div class="form-error" *ngIf="error" role="alert">{{ error }}</div>
        <div class="actions"><a routerLink="/marketplace">Cancel</a><button type="button" class="secondary" [disabled]="saving || !listingForm.valid" (click)="save('DRAFT')">{{ saving && status === 'DRAFT' ? 'Saving…' : 'Save draft' }}</button><button type="submit" class="primary" [disabled]="saving || !listingForm.valid">{{ saving && status === 'PUBLISHED' ? 'Publishing…' : 'Publish listing' }}</button></div>
      </form>
      <div class="toast" *ngIf="success" role="status">{{ success }}</div>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;background:#f6f7fa;color:#202838;font-family:Inter,Arial,sans-serif}.page{max-width:980px;margin:auto;padding:0 24px 55px}.topbar{height:72px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e2e6ed}.brand{color:#162648;font-size:17px;font-weight:800;text-decoration:none}.brand span{color:#65738a;font-weight:500}.back,.breadcrumbs{color:#5f6d83;font-size:12px;text-decoration:none}.breadcrumbs{display:flex;gap:9px;margin:24px 0}.breadcrumbs a{color:#0750bd;text-decoration:none}.page-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:22px}.eyebrow{margin:0 0 8px;color:#0750bd;font-size:10px;font-weight:800;letter-spacing:1.3px}.page-heading h1{margin:0;color:#18243c;font:700 32px Georgia,serif}.page-heading p:last-child{margin:8px 0;color:#697589;font-size:13px}.step{padding:8px 11px;border-radius:20px;background:#e7efff;color:#0649bd;font-size:10px;font-weight:800;letter-spacing:.5px}.form-section{margin:14px 0;padding:23px 25px;border:1px solid #e1e5eb;border-radius:11px;background:#fff;box-shadow:0 2px 8px #172b4d08}.section-title{display:flex;align-items:center;gap:12px;margin-bottom:20px}.section-icon{display:grid;width:35px;height:35px;place-items:center;border-radius:9px;background:#edf3ff;color:#0750bd;font-weight:800}.section-title h2{margin:0;font-size:16px}.section-title p{margin:4px 0 0;color:#788296;font-size:11px}.two-col{display:grid;grid-template-columns:1fr 1fr;gap:22px}.form-section label{display:block;color:#47536a;font-size:12px;font-weight:700}.required{color:#bd3b3b}.form-section input:not([type=checkbox]),.form-section select,.form-section textarea{box-sizing:border-box;width:100%;margin-top:8px;padding:11px 12px;border:1px solid #d9dfe8;border-radius:7px;background:#fff;color:#202838;font:400 13px Inter,Arial,sans-serif}.form-section input,.form-section select{height:43px}.form-section textarea{resize:vertical;min-height:130px;line-height:1.5}.form-section small{display:block;margin-top:6px;color:#8992a0;font-size:10px;font-weight:400}.character-count{text-align:right}.align-end{align-items:end}.price-input{position:relative}.price-input span{position:absolute;top:21px;left:12px;z-index:1;color:#67738a;font-size:12px}.price-input input{padding-left:28px!important}.toggle-row{height:43px;box-sizing:border-box;display:flex!important;align-items:center;justify-content:space-between;padding:0 13px;border:1px solid #e0e4eb;border-radius:7px;background:#f8f9fb}.toggle-row strong{display:block;color:#303b50;font-size:12px}.toggle-row small{margin-top:4px!important}.toggle-row input{width:18px;height:18px;accent-color:#0750bd}.dropzone{min-height:130px;box-sizing:border-box;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:7px;border:2px dashed #d3dbe8;border-radius:10px;background:#fafbfc;text-align:center;cursor:pointer}.dropzone:hover{border-color:#7da1dd}.dropzone .upload-icon{display:grid;width:30px;height:30px;place-items:center;border-radius:50%;background:#edf3ff;color:#0750bd;font-size:19px}.dropzone strong{color:#34425a;font-size:12px}.dropzone span:last-of-type{color:#858e9c;font-size:10px;font-weight:400}.dropzone input{display:none}.upload-error,.form-error{margin-top:10px;color:#a52b32;font-size:12px}.asset-preview{display:flex;align-items:center;gap:10px;margin-top:12px;padding:10px;border:1px solid #e1e5eb;border-radius:8px;color:#566175;font-size:11px}.asset-preview img{width:42px;height:42px;object-fit:cover;border-radius:4px}.asset-preview button{margin-left:auto;border:0;background:none;color:#a52b32;cursor:pointer}.actions{display:flex;justify-content:flex-end;align-items:center;gap:11px;margin-top:22px;padding-top:18px;border-top:1px solid #e1e5eb}.actions a{margin-right:auto;color:#657188;font-size:12px;text-decoration:none}.actions button{height:42px;padding:0 17px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer}.secondary{border:1px solid #d5dbe5;background:white;color:#36445d}.primary{border:1px solid #0649bd;background:#0649bd;color:white}.actions button:disabled{opacity:.55;cursor:not-allowed}.toast{position:fixed;right:20px;bottom:20px;padding:13px 17px;border-radius:8px;background:#08723b;color:white;box-shadow:0 8px 24px #172b4d30;font-size:13px}@media(max-width:650px){.page{padding:0 14px 35px}.topbar{height:60px}.page-heading h1{font-size:27px}.form-section{padding:18px 15px}.two-col{grid-template-columns:1fr;gap:15px}.actions{flex-wrap:wrap}.actions a{width:100%;margin-bottom:4px}.actions button{flex:1;padding:0 9px}}
  `]
})
export class CreateListingPageComponent {
  listing = { title: '', description: '', price: 0, resourceType: '', institutionalAccessOnly: false };
  selectedFile: File | null = null;
  previewUrl = '';
  fileError = '';
  error = '';
  success = '';
  saving = false;
  status: 'DRAFT' | 'PUBLISHED' = 'PUBLISHED';

  constructor(private readonly auth: AuthService, private readonly marketplace: MarketplaceApiService, private readonly router: Router) {}

  selectFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.fileError = '';
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { this.fileError = 'The selected file exceeds the 50 MB limit.'; return; }
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) { this.fileError = 'Choose a JPG, PNG, WebP, or PDF file.'; return; }
    this.selectedFile = file;
    this.previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
  }

  removeFile(): void {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = '';
    this.selectedFile = null;
  }

  save(status: 'DRAFT' | 'PUBLISHED'): void {
    const user = this.auth.getUser();
    if (!user) { this.error = 'Sign in with a seller account to create a listing.'; return; }
    if (this.fileError) { this.error = this.fileError; return; }
    this.status = status;
    this.error = '';
    this.success = '';
    this.saving = true;
    const saveListing = (imageUrl?: string) => {
      const request: CreateMarketplaceListing = { ...this.listing, sellerId: user.userId, imageUrl, status };
      this.marketplace.createListing(request).subscribe({
        next: () => {
          this.saving = false;
          this.success = status === 'DRAFT' ? 'Draft saved.' : 'Your resource has been published.';
          if (status === 'PUBLISHED') setTimeout(() => void this.router.navigateByUrl('/marketplace'), 800);
        },
        error: () => { this.saving = false; this.error = 'Unable to save this listing. Check your details and try again.'; }
      });
    };
    if (this.selectedFile) {
      this.marketplace.upload(this.selectedFile).subscribe({
        next: result => saveListing(result.url),
        error: () => { this.saving = false; this.error = 'The asset upload failed. Please try again.'; }
      });
    } else saveListing();
  }
}
