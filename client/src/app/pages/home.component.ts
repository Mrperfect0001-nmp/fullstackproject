import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { QuizService, QuizListItem } from '../services/quiz.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { QuizCardComponent } from '../components/quiz-card.component';
import { SkeletonLoaderComponent } from '../components/skeleton-loader.component';
import { timeout } from 'rxjs/operators';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, QuizCardComponent, SkeletonLoaderComponent],
  template: `
    <div class="max-w-6xl mx-auto px-4 py-10">
      <header class="text-center mb-10">
        <h1 class="text-4xl font-bold mb-4">Welcome to QuizMaster Pro</h1>
        <p class="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
          Discover quizzes, challenge yourself, and compete on the leaderboard.
        </p>
        <div class="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            routerLink="/quizzes"
            class="bg-primary text-white rounded-xl px-6 py-3 font-medium hover:opacity-90"
            >Browse Quizzes</a
          >
          <a
            routerLink="/leaderboard"
            class="border border-primary text-primary rounded-xl px-6 py-3 font-medium hover:bg-primary/10"
            >Leaderboard</a
          >
        </div>
      </header>

      <section class="mb-10">
        <h2 class="text-2xl font-semibold mb-6">Featured Quizzes</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          @if (isLoading()) {
            <app-skeleton-loader *ngFor="let i of [0, 1, 2]" type="quiz-card"></app-skeleton-loader>
          }
          @for (quiz of featuredQuizzes(); track quiz._id) {
            <app-quiz-card [data]="quiz"></app-quiz-card>
          }
          @if (!isLoading() && featuredQuizzes().length === 0) {
            <div class="col-span-full text-center text-gray-500 py-10">
              <p>No quizzes available yet. Check back soon!</p>
            </div>
          }
        </div>
      </section>

      <!-- Questions by Category Section -->
      <section class="mb-10">
        <h2 class="text-2xl font-semibold mb-6">Practice Questions</h2>
        <div class="space-y-6">
          @for (category of categoriesWithQuestions(); track category._id) {
            <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
              <h3 class="text-xl font-semibold mb-4">{{ category.icon }} {{ category.name }}</h3>
              <div class="space-y-4">
                @for (question of category.recentQuestions; track question._id) {
                  <div class="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                    <p class="font-medium mb-2">{{ question.text }}</p>
                    <div class="space-y-2">
                      @for (option of question.options; track option.text) {
                        <div class="flex items-start gap-2">
                          <span class="text-gray-400">•</span>
                          <span class="text-sm">{{ option.text }}</span>
                          @if (option.isCorrect) {
                            <span class="text-green-600 text-xs ml-auto">✓ Correct</span>
                          }
                        </div>
                      }
                    </div>
                    @if (question.explanation) {
                      <p class="text-xs text-gray-600 dark:text-gray-400 mt-2 italic">
                        💡 {{ question.explanation }}
                      </p>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </section>

      <section class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <a
          routerLink="/quizzes"
          class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm hover:shadow-lg hover:border-primary transition cursor-pointer"
        >
          <h2 class="text-xl font-semibold mb-2">🎮 Play Quizzes</h2>
          <p class="text-gray-600 dark:text-gray-300">Choose from categories and difficulty levels, then compete against the clock.</p>
        </a>
        <a
          routerLink="/profile"
          class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm hover:shadow-lg hover:border-primary transition cursor-pointer"
        >
          <h2 class="text-xl font-semibold mb-2">📊 Track Progress</h2>
          <p class="text-gray-600 dark:text-gray-300">Your stats, achievements, and history are saved automatically.</p>
        </a>
        <a
          routerLink="/leaderboard"
          class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm hover:shadow-lg hover:border-primary transition cursor-pointer"
        >
          <h2 class="text-xl font-semibold mb-2">🏆 Compete Globally</h2>
          <p class="text-gray-600 dark:text-gray-300">See where you rank in the global and weekly leaderboards.</p>
        </a>
      </section>
    </div>
  `,
})
export class HomeComponent implements OnInit {
  featuredQuizzes = signal<QuizListItem[]>([]);
  categoriesWithQuestions = signal<any[]>([]);
  isLoading = signal(true);

  constructor(
    private quizService: QuizService,
    private http: HttpClient
  ) {}

  ngOnInit() {
    this.quizService.getQuizzes(1, 6).subscribe({
      next: (response) => {
        this.featuredQuizzes.set(response.data.quizzes);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('❌ Error loading quizzes:', err);
        this.isLoading.set(false);
      },
    });

    // Load categories with recent questions
    this.http.get<{ success: boolean; data: { categories: any[] } }>(
      `${environment.apiUrl}/categories`
    ).pipe(
      timeout(5000) // 5 second timeout
    ).subscribe({
      next: (response) => {
        if (response?.data?.categories) {
          const categoriesWithQuestions = response.data.categories
            .filter((cat: any) => cat.recentQuestions && cat.recentQuestions.length > 0)
            .map((cat: any) => ({
              ...cat,
              recentQuestions: cat.recentQuestions.slice(0, 3)
            }));
          this.categoriesWithQuestions.set(categoriesWithQuestions);
          console.log('✅ Loaded categories:', categoriesWithQuestions.length);
        }
      },
      error: (err) => {
        console.error('❌ Error loading categories:', err);
        this.categoriesWithQuestions.set([]);
      },
    });
  }
}
