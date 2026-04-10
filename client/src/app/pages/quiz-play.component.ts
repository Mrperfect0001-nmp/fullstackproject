import { CommonModule } from '@angular/common';
import { Component, OnDestroy, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QuizService } from '../services/quiz.service';
import { ScoreService, AnswerState } from '../services/score.service';
import { ToastService } from '../services/toast.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-quiz-play',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-4xl mx-auto px-4 py-10">
      <button class="text-sm text-primary hover:underline mb-6" (click)="router.navigate(['/quizzes'])">
        ← Back to quizzes
      </button>

      <ng-container *ngIf="quiz() as q; else loading">
        <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 class="text-2xl font-semibold">{{ q.title }}</h1>
              <p class="text-gray-600 dark:text-gray-300">Question {{ currentIndex() + 1 }} / {{ q.questions.length }}</p>
            </div>
            <div class="text-right">
              <div class="text-sm">Time remaining: {{ remaining() }}s</div>
              <div class="text-sm">Score estimate: {{ estimate() }}</div>
            </div>
          </div>

          <div class="mt-6">
            <div class="text-lg font-medium mb-4">{{ currentQuestion()?.text }}</div>
            <div class="grid gap-3">
              <button
                *ngFor="let option of currentQuestion()?.options"
                type="button"
                [class]="buttonClass(option.text)"
                (click)="select(option.text)"
                [disabled]="answered()"
              >
                {{ option.text }}
              </button>
            </div>
          </div>

          <div class="mt-6 flex flex-col md:flex-row md:justify-between gap-3">
            <button
              type="button"
              class="text-sm text-primary hover:underline"
              (click)="prev()"
              [disabled]="currentIndex() === 0"
            >
              Previous
            </button>

            <div class="flex gap-3">
              <button
                type="button"
                class="text-sm text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-800"
                (click)="skipQuestion()"
              >
                Skip
              </button>

              <button
                type="button"
                class="bg-primary text-white rounded-xl px-6 py-2 font-medium hover:opacity-90"
                (click)="nextOrSubmit()"
                [disabled]="!answered()"
              >
                {{ isLastQuestion() ? 'Submit' : 'Next' }}
              </button>
            </div>
          </div>

          <div class="mt-4 text-sm text-gray-500">
            You cannot change answers after moving to the next question.
          </div>
        </div>
      </ng-container>

      <ng-template #loading>
        <div class="text-center py-10">Loading quiz...</div>
      </ng-template>
    </div>
  `,
})
export class QuizPlayComponent implements OnDestroy {
  quiz = signal<any | null>(null);
  currentIndex = signal(0);
  remaining = signal(0);
  timerId?: number;

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    private quizService: QuizService,
    private scoreService: ScoreService,
    private toast: ToastService,
    private auth: AuthService
  ) {
    this.scoreService.load();
    const state = this.scoreService.current();
    if (!state || !state.quizId) {
      this.router.navigate(['/quizzes']);
      return;
    }

    this.quizService.getQuizzes(1, 1).subscribe();

    const slug = this.route.snapshot.paramMap.get('slug');
    if (!slug) {
      this.router.navigate(['/quizzes']);
      return;
    }

    this.quizService.getBySlug(slug).subscribe((res) => {
      this.quiz.set(res.data.quiz);
      const existingIndex = state.currentQuestionIndex;
      this.currentIndex.set(existingIndex);
      this.startTimer();
    });
  }

  currentQuestion() {
    return this.quiz()?.questions?.[this.currentIndex()];
  }

  answered(): boolean {
    const current = this.scoreService.current();
    if (!current) return false;
    return current.answers.some((a) => a.questionId === this.currentQuestion()?._id);
  }

  estimate(): number {
    const quiz = this.quiz();
    const state = this.scoreService.current();
    const total = quiz?.questions?.length ?? 0;
    if (!quiz || !state || total === 0) return 0;
    const answered = state.answers.length;
    return Math.round((answered / total) * 100);
  }

  prev(): void {
    const index = this.currentIndex();
    if (index <= 0) return;

    const nextIndex = index - 1;
    this.currentIndex.set(nextIndex);
    this.scoreService.setCurrentQuestion(nextIndex);
    this.remaining.set(this.quiz()?.timeLimit ?? 0);
  }

  select(answer: string): void {
    const current = this.quiz();
    if (!current) return;

    const question = this.currentQuestion();
    if (!question) return;

    const timeTaken = current.timeLimit - this.remaining();
    const answerState: AnswerState = {
      questionId: question._id,
      selected: [answer],
      timeTaken,
    };

    this.scoreService.setAnswer(answerState);
  }

  buttonClass(option: string): string {
    const selected = this.scoreService.current()?.answers.find((a) => a.questionId === this.currentQuestion()?._id);
    if (!selected) return 'text-left rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800';
    const isSelected = selected.selected.includes(option);
    return isSelected
      ? 'text-left rounded-xl border border-primary bg-primary/10 px-4 py-3'
      : 'text-left rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800';
  }

  startTimer(): void {
    const quiz = this.quiz();
    if (!quiz) return;

    this.remaining.set(quiz.timeLimit);

    this.timerId = window.setInterval(() => {
      const left = this.remaining() - 1;
      if (left <= 0) {
        this.remaining.set(0);
        this.handleTimeout();
        return;
      }
      this.remaining.set(left);
    }, 1000);
  }

  handleTimeout(): void {
    this.recordSkipIfMissing();
    this.toast.show('Time is up for this question. It was skipped and will count as zero.', 'warning');
    this.nextOrSubmit();
  }

  private recordSkipIfMissing(): void {
    const question = this.currentQuestion();
    if (!question) return;
    const state = this.scoreService.current();
    if (!state) return;
    const existing = state.answers.find((a) => a.questionId === question._id);
    if (existing) return;

    const timeTaken = this.quiz()?.timeLimit ? this.quiz()!.timeLimit - this.remaining() : 0;
    this.scoreService.setAnswer({
      questionId: question._id,
      selected: [],
      timeTaken,
    });
  }

  skipQuestion(): void {
    this.recordSkipIfMissing();
    this.nextOrSubmit();
  }

  nextOrSubmit(): void {
    if (!this.answered()) {
      this.toast.show('Please answer the question or use Skip to move on.', 'warning');
      return;
    }

    if (this.isLastQuestion()) {
      this.submit();
      return;
    }
    this.currentIndex.set(this.currentIndex() + 1);
    this.scoreService.setCurrentQuestion(this.currentIndex());
    this.remaining.set(this.quiz()?.timeLimit ?? 0);
  }

  isLastQuestion(): boolean {
    const quiz = this.quiz();
    return this.currentIndex() >= (quiz?.questions?.length ?? 1) - 1;
  }

  submit(): void {
    const state = this.scoreService.current();
    if (!state) return;

    this.quizService.submit(state.quizId, state.answers).subscribe({
      next: (res) => {
        this.scoreService.clear();
        this.auth.loadCurrentUser().subscribe(); // Refresh user data
        this.router.navigate(['/results', res.data.score._id]);
      },
      error: () => {
        this.toast.show('Failed to submit quiz. Please try again.', 'error');
      },
    });
  }

  ngOnDestroy(): void {
    if (this.timerId !== undefined) {
      clearInterval(this.timerId);
    }
  }
}
