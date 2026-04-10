import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      *ngIf="show"
      class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      (keydown.escape)="cancel()"
    >
      <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-lg max-w-md w-full p-6">
        <h2 class="text-lg font-semibold mb-4">{{ title }}</h2>
        <p class="text-gray-600 dark:text-gray-300 mb-6">{{ message }}</p>
        <div class="flex gap-3 justify-end">
          <button
            type="button"
            class="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            (click)="cancel()"
          >
            {{ cancelText }}
          </button>
          <button
            type="button"
            class="px-4 py-2 rounded-xl bg-primary text-white hover:opacity-90"
            (click)="confirm()"
          >
            {{ confirmText }}
          </button>
        </div>
      </div>
    </div>
  `,
  host: {
    '(document:keydown)': 'onKeyDown($event)',
  },
})
export class ConfirmModalComponent {
  @Input() show = false;
  @Input() title = 'Confirm';
  @Input() message = 'Are you sure?';
  @Input() confirmText = 'Confirm';
  @Input() cancelText = 'Cancel';
  @Output() confirmed = new EventEmitter<boolean>();

  confirm() {
    this.confirmed.emit(true);
    this.show = false;
  }

  cancel() {
    this.confirmed.emit(false);
    this.show = false;
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      this.cancel();
    }
  }
}
