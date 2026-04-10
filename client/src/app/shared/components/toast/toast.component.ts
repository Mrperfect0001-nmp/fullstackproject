import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ToastService, ToastType } from '../../../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed bottom-5 right-5 z-50 space-y-2">
      @for (toast of toastService.list(); track toast.id) {
        <div
          class="flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg transition-all duration-300 animate-in slide-in-from-right-2"
          [ngClass]="getToastClasses(toast.type)"
        >
          <span class="text-lg">{{ getIcon(toast.type) }}</span>
          <span class="flex-1 text-sm font-medium">{{ toast.message }}</span>
          <button
            (click)="toastService.dismiss(toast.id)"
            class="text-current hover:opacity-75 transition-opacity"
            aria-label="Dismiss toast"
          >
            ×
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .animate-in {
      animation: slideIn 0.3s ease-out;
    }

    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
  `]
})
export class ToastComponent {
  toastService = inject(ToastService);

  getToastClasses(type: ToastType): string {
    const baseClasses = 'text-white';
    switch (type) {
      case 'success':
        return 'bg-emerald-500 text-white';
      case 'error':
        return 'bg-red-500 text-white';
      case 'warning':
        return 'bg-amber-400 text-gray-900';
      case 'info':
        return 'bg-indigo-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  }

  getIcon(type: ToastType): string {
    switch (type) {
      case 'success':
        return '✓';
      case 'error':
        return '✕';
      case 'warning':
        return '⚠';
      case 'info':
        return 'ℹ';
      default:
        return 'ℹ';
    }
  }
}