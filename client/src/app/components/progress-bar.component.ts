import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-progress-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-4">
      <div
        class="bg-primary h-2 rounded-full transition-all duration-500"
        [style.width.%]="progress"
      ></div>
    </div>
    <div class="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300">
      <span>Question {{ current }} of {{ total }}</span>
      <div class="flex gap-1">
        <span
          *ngFor="let i of [].constructor(total); let idx = index"
          class="w-2 h-2 rounded-full"
          [ngClass]="idx < current ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'"
        ></span>
      </div>
    </div>
  `,
})
export class ProgressBarComponent {
  @Input({ required: true }) current!: number;
  @Input({ required: true }) total!: number;

  get progress(): number {
    return (this.current / this.total) * 100;
  }
}
