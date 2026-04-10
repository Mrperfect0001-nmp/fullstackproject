import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { QuizListItem } from '../services/quiz.service';

@Component({
  selector: 'app-quiz-card',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <a
      [routerLink]="['/quizzes', data?.slug]"
      class="block bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6 hover:shadow-md transition"
    >
      <div class="flex items-center justify-between gap-3 mb-3">
        <div class="text-sm font-semibold">{{ data?.category?.name }}</div>
        <span
          class="text-xs font-semibold px-3 py-1 rounded-full"
          [ngClass]="{
            'bg-emerald-50 text-emerald-700': data?.difficulty === 'easy',
            'bg-amber-50 text-amber-700': data?.difficulty === 'medium',
            'bg-red-50 text-red-700': data?.difficulty === 'hard'
          }"
        >
          {{ data?.difficulty | titlecase }}
        </span>
      </div>
      <h2 class="text-lg font-semibold mb-2">{{ data?.title }}</h2>
      <p class="text-sm text-gray-600 dark:text-gray-300 mb-4">{{ data?.description }}</p>
      <div class="flex items-center justify-between text-sm text-gray-500">
        <span>{{ data?.playCount }} plays</span>
        <span>⭐ {{ data?.avgRating }}</span>
      </div>
    </a>
  `,
})
export class QuizCardComponent {
  @Input({ required: true }) data!: QuizListItem;
}
