import { CommonModule } from '@angular/common';
import { Component, computed } from '@angular/core';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      <ng-container *ngFor="let toast of toasts()">
        <div
          class="max-w-sm w-full rounded-2xl border p-4 shadow-lg flex items-start gap-3"
          [ngClass]="{
            'bg-green-50 border-green-200 text-green-800': toast.type === 'success',
            'bg-red-50 border-red-200 text-red-800': toast.type === 'error',
            'bg-yellow-50 border-yellow-200 text-yellow-800': toast.type === 'warning',
            'bg-blue-50 border-blue-200 text-blue-800': toast.type === 'info'
          }"
        >
          <div class="flex-1 text-sm">{{ toast.message }}</div>
          <button
            type="button"
            class="text-current opacity-70 hover:opacity-100"
            (click)="dismiss(toast.id)"
          >
            ✕
          </button>
        </div>
      </ng-container>
    </div>
  `,
})
export class ToastComponent {
  toasts = this.toastService.list;

  constructor(private toastService: ToastService) {}

  dismiss(id: string): void {
    this.toastService.dismiss(id);
  }
}
