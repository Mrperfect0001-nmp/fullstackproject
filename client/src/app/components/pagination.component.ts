import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex items-center justify-center gap-2 mt-8" *ngIf="totalPages > 1">
      <button
        type="button"
        class="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
        [disabled]="currentPage === 1"
        (click)="goToPage(currentPage - 1)"
      >
        Previous
      </button>

      <ng-container *ngFor="let page of pages">
        <button
          *ngIf="page !== '...' && page !== ''"
          type="button"
          class="px-3 py-2 rounded-lg border"
          [ngClass]="page === currentPage ? 'bg-primary text-white border-primary' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'"
          (click)="goToPage(page)"
        >
          {{ page }}
        </button>
        <span *ngIf="page === '...'" class="px-2 py-2">...</span>
      </ng-container>

      <button
        type="button"
        class="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
        [disabled]="currentPage === totalPages"
        (click)="goToPage(currentPage + 1)"
      >
        Next
      </button>
    </div>
  `,
})
export class PaginationComponent {
  @Input({ required: true }) currentPage!: number;
  @Input({ required: true }) totalPages!: number;
  @Output() pageChange = new EventEmitter<number>();

  get pages(): (number | string)[] {
    const pages: (number | string)[] = [];
    const delta = 2;

    for (let i = Math.max(2, this.currentPage - delta); i <= Math.min(this.totalPages - 1, this.currentPage + delta); i += 1) {
      pages.push(i);
    }

    if (this.currentPage - delta > 2) {
      pages.unshift('...');
    }
    if (this.currentPage + delta < this.totalPages - 1) {
      pages.push('...');
    }

    if (this.totalPages > 1) {
      pages.unshift(1);
      pages.push(this.totalPages);
    }

    return pages;
  }

  goToPage(page: number | string) {
    if (typeof page === 'number' && page >= 1 && page <= this.totalPages) {
      this.pageChange.emit(page);
    }
  }
}
