import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { LoadingService } from '../services/loading.service';

@Component({
  selector: 'app-loading',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      *ngIf="loading.isLoading()"
      class="fixed inset-0 bg-black/30 z-50 flex items-center justify-center"
    >
      <div class="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
    </div>
  `,
})
export class LoadingComponent {
  loading = this.loadingService;

  constructor(private loadingService: LoadingService) {}
}
