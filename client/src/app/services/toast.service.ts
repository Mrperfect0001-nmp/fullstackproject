import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  createdAt: number;
}

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private toasts = signal<Toast[]>([]);
  readonly list = this.toasts.asReadonly();

  show(message: string, type: ToastType = 'info'): void {
    const id = crypto.randomUUID();
    const toast: Toast = { id, message, type, createdAt: Date.now() };
    this.toasts.update((curr) => [...curr, toast]);

    setTimeout(() => this.dismiss(id), 4000);
  }

  dismiss(id: string): void {
    this.toasts.update((curr) => curr.filter((toast) => toast.id !== id));
  }
}
