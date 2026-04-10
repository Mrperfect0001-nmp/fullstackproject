import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { QuizService, QuizListItem } from '../services/quiz.service';
import { QuizCardComponent } from '../components/quiz-card.component';
import { PaginationComponent } from '../components/pagination.component';
import { SkeletonLoaderComponent } from '../components/skeleton-loader.component';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-quizzes',
  standalone: true,
  imports: [CommonModule, FormsModule, QuizCardComponent, PaginationComponent, SkeletonLoaderComponent],
  template: `
    <div class="max-w-6xl mx-auto px-4 py-10">
      <div class="flex items-center gap-3 mb-6">
        <button
          (click)="goBack()"
          class="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          ← Back
        </button>
        <div class="flex-1">
          <h1 class="text-2xl font-semibold">{{ category() ? categoryName() : 'Quizzes' }}</h1>
        </div>
      </div>

      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <input
          type="text"
          placeholder="Search quizzes..."
          class="w-full md:w-72 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          [(ngModel)]="query"
          (ngModelChange)="search()"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        @if (error()) {
          <div class="col-span-full text-center py-10">
            <p class="text-red-600 dark:text-red-400 font-medium">{{ error() }}</p>
            <button
              class="mt-4 text-sm text-primary hover:underline"
              (click)="loadQuizzes()"
            >
              Try again
            </button>
          </div>
        } @else if (isLoading()) {
          <app-skeleton-loader *ngFor="let i of [0, 1, 2, 3, 4, 5]" type="quiz-card"></app-skeleton-loader>
        } @else if (quizzes().length === 0) {
          <div class="col-span-full text-center py-10">
            <p class="text-gray-600 dark:text-gray-300">No quizzes found.</p>
          </div>
        } @else {
          <app-quiz-card *ngFor="let quiz of quizzes()" [data]="quiz"></app-quiz-card>
        }
      </div>

      <app-pagination
        [currentPage]="page()"
        [totalPages]="totalPages()"
        (pageChange)="goToPage($event)"
      ></app-pagination>
    </div>
  `,
})
export class QuizzesComponent {
  quizzes = signal<QuizListItem[]>([]);
  page = signal(1);
  totalPages = signal(1);
  query = '';
  error = signal<string | null>(null);
  isLoading = signal(true);
  category = signal<string | null>(null);
  categoryName = signal<string>('');

  constructor(private quizService: QuizService, private router: Router, private route: ActivatedRoute) {
    this.route.params.subscribe(params => {
      this.category.set(params['category'] || null);
      this.page.set(1);
      this.query = '';
      this.loadQuizzes();
    });
  }

  loadQuizzes() {
    this.isLoading.set(true);
    this.error.set(null);
    this.quizService.getQuizzes(this.page(), 12, this.category() || undefined, undefined, this.query).subscribe({
      next: (response) => {
        this.quizzes.set(response.data.quizzes);
        this.totalPages.set(response.data.pagination.pages);
        if (this.category()) {
          // Set category name from first quiz's category
          const firstQuiz = response.data.quizzes[0];
          if (firstQuiz) {
            this.categoryName.set(`${firstQuiz.category.name} Quizzes`);
          } else {
            this.categoryName.set('Category Quizzes');
          }
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('❌ Error loading quizzes:', err);
        this.error.set(err.error?.error || 'Failed to load quizzes. Please try again.');
        this.isLoading.set(false);
      },
    });
  }

  search() {
    this.page.set(1);
    this.loadQuizzes();
  }

  goToPage(page: number) {
    this.page.set(page);
    this.loadQuizzes();
  }

  goBack(): void {
    this.router.navigate(['/']);
  }
}
