import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private counter = signal(0);
  readonly isLoading = this.counter.asReadonly();

  show(): void {
    this.counter.set(this.counter() + 1);
  }

  hide(): void {
    this.counter.set(Math.max(0, this.counter() - 1));
  }
}
