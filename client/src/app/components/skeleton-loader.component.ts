import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="animate-pulse">
      <div *ngIf="type === 'quiz-card'" class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
        <div class="flex items-center justify-between gap-3 mb-3">
          <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
          <div class="h-5 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
        </div>
        <div class="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
        <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full mb-1"></div>
        <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3 mb-4"></div>
        <div class="flex items-center justify-between">
          <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-12"></div>
          <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8"></div>
        </div>
      </div>

      <div *ngIf="type === 'text'" class="h-4 bg-gray-200 dark:bg-gray-700 rounded" [style.width]="width"></div>
    </div>
  `,
})
export class SkeletonLoaderComponent {
  @Input() type: 'quiz-card' | 'text' = 'text';
  @Input() width = '100%';
}
