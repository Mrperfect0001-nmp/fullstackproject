import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { QuizService, QuizDetail } from '../services/quiz.service';
import { ScoreService } from '../services/score.service';

@Component({
  selector: 'app-quiz-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="max-w-4xl mx-auto px-4 py-10">
      <button
        class="mb-6 text-sm text-primary hover:underline"
        (click)="router.navigate(['/quizzes'])"
      >
        ← Back to quizzes
      </button>

      @if (error()) {
        <div class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6 mb-6">
          <p class="text-red-700 dark:text-red-300 font-medium">⚠️ {{ error() }}</p>
          <button
            class="mt-4 text-sm text-red-600 dark:text-red-400 hover:underline"
            (click)="router.navigate(['/quizzes'])"
          >
            Return to quizzes
          </button>
        </div>
      } @else if (isLoading()) {
        <div class="text-center py-10">
          <p class="text-gray-600 dark:text-gray-300">Loading quiz...</p>
        </div>
      } @else if (quiz()) {
        <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-8 shadow-sm">
          <header class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 class="text-3xl font-semibold mb-2">{{ quiz()?.title }}</h1>
              <p class="text-gray-600 dark:text-gray-300">{{ quiz()?.description }}</p>
            </div>
            <div class="flex flex-col items-start md:items-end gap-2">
              <span class="text-sm font-medium">Category: {{ quiz()?.category?.name }}</span>
              <span class="text-sm font-medium">Difficulty: {{ quiz()?.difficulty | titlecase }}</span>
              <span class="text-sm font-medium">Time per question: {{ quiz()?.timeLimit }}s</span>
            </div>
          </header>

          <div class="mt-8 flex flex-col md:flex-row gap-4">
            <div class="flex-1">
              <h2 class="text-xl font-semibold mb-3">Questions</h2>
              <p class="text-sm text-gray-600 dark:text-gray-300">{{ quiz()?.questions?.length || 0 }} questions</p>
            </div>
            <div class="flex items-center gap-3">
              <button
                class="bg-primary text-white rounded-xl px-6 py-3 font-medium hover:opacity-90"
                (click)="startQuiz()"
              >
                Start Quiz
              </button>
              <span class="text-sm text-gray-500">Passing score: {{ quiz()?.passingScore }}%</span>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class QuizDetailComponent {
  quiz = signal<QuizDetail | null>(null);
  error = signal<string | null>(null);
  isLoading = signal(true);

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    private quizService: QuizService,
    private scoreService: ScoreService
  ) {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (slug) {
      quizService.getBySlug(slug).subscribe({
        next: (res) => {
          this.quiz.set(res.data.quiz);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('❌ Error loading quiz:', err);
          const message = err.status === 404
            ? 'The requested quiz was not found. It may have been removed or the URL is incorrect.'
            : (err.error?.error || 'Failed to load quiz. Please try again.');
          this.error.set(message);
          this.isLoading.set(false);
        },
      });
    }
  }

  startQuiz(): void {
    const quiz = this.quiz();
    if (!quiz) return;

    this.scoreService.start(quiz._id);
    this.router.navigate(['/quizzes', quiz.slug, 'play']);
  }
}
