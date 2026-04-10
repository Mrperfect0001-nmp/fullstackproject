import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';

@Component({
  selector: 'app-timer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative w-16 h-16">
      <svg class="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
        <path
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-dasharray="100, 100"
          class="text-gray-200 dark:text-gray-700"
        />
        <path
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-dasharray="{{ progress }}, 100"
          class="transition-all duration-1000"
          [ngClass]="{
            'text-green-500': progress > 50,
            'text-amber-500': progress > 25 && progress <= 50,
            'text-red-500': progress <= 25
          }"
        />
      </svg>
      <div class="absolute inset-0 flex items-center justify-center text-sm font-semibold">
        {{ remaining }}
      </div>
    </div>
  `,
})
export class TimerComponent implements OnInit, OnDestroy {
  @Input({ required: true }) duration!: number; // in seconds
  @Output() timeUp = new EventEmitter<void>();

  remaining = this.duration;
  progress = 100;
  private interval?: number;

  ngOnInit() {
    this.startTimer();
  }

  ngOnDestroy() {
    this.clearTimer();
  }

  private startTimer() {
    this.interval = window.setInterval(() => {
      this.remaining -= 1;
      this.progress = (this.remaining / this.duration) * 100;

      if (this.remaining <= 0) {
        this.clearTimer();
        this.timeUp.emit();
      }
    }, 1000);
  }

  private clearTimer() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = undefined;
    }
  }
}
