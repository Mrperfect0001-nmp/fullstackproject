import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TriviaImportService } from '../../core/services/trivia-import.service';
import { AdminService } from '../../services/admin.service';
import { ToastService } from '../../services/toast.service';
import { LoadingService } from '../../services/loading.service';
import {
  ImportCriteria,
  NormalizedQuestion,
  OPENTDB_CATEGORIES,
  TRIVIA_API_CATEGORIES,
  GenerateQuizDto,
} from '../../core/models/trivia-import.model';

@Component({
  selector: 'app-quiz-generator',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="max-w-4xl mx-auto px-4 py-8">
      <!-- Header -->
      <div class="mb-8">
        <h1 class="text-4xl font-bold mb-2">Auto-Generate Quiz</h1>
        <p class="text-gray-600 dark:text-gray-400">
          Create quizzes instantly using free trivia APIs. No API keys required.
        </p>
      </div>

      <!-- Stepper -->
      <div class="mb-8 flex gap-4 items-center justify-between">
        <div
          class="flex-1 text-center pb-4"
          [class.border-b-4]="currentStep() === 1"
          [class.border-primary]="currentStep() === 1"
        >
          <div
            class="inline-block w-10 h-10 rounded-full text-white font-bold text-center leading-10"
            [class.bg-primary]="currentStep() >= 1"
            [class.bg-gray-300]="currentStep() < 1"
          >
            1
          </div>
          <p class="mt-2 font-semibold">Criteria</p>
        </div>
        <div class="flex-1 h-1 bg-gray-300 mb-4"></div>
        <div
          class="flex-1 text-center pb-4"
          [class.border-b-4]="currentStep() === 2"
          [class.border-primary]="currentStep() === 2"
        >
          <div
            class="inline-block w-10 h-10 rounded-full text-white font-bold text-center leading-10"
            [class.bg-primary]="currentStep() >= 2"
            [class.bg-gray-300]="currentStep() < 2"
          >
            2
          </div>
          <p class="mt-2 font-semibold">Preview</p>
        </div>
        <div class="flex-1 h-1 bg-gray-300 mb-4"></div>
        <div
          class="flex-1 text-center pb-4"
          [class.border-b-4]="currentStep() === 3"
          [class.border-primary]="currentStep() === 3"
        >
          <div
            class="inline-block w-10 h-10 rounded-full text-white font-bold text-center leading-10"
            [class.bg-primary]="currentStep() >= 3"
            [class.bg-gray-300]="currentStep() < 3"
          >
            3
          </div>
          <p class="mt-2 font-semibold">Review</p>
        </div>
      </div>

      <!-- Step 1: Criteria -->
      @if (currentStep() === 1) {
        <div class="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-6">
          <form [formGroup]="criteriaForm" (ngSubmit)="previewQuestionsClick()">
            <!-- Info Banner -->
            <div class="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p class="text-sm text-blue-900 dark:text-blue-200">
                <strong>ℹ️ Note:</strong> Questions are fetched from Open Trivia Database (opentdb.com) and The
                Trivia API (the-trivia-api.com) — both free, no API key required.
              </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <!-- Quiz Title -->
              <div class="md:col-span-2">
                <label class="block text-sm font-semibold mb-2">Quiz Title *</label>
                <input
                  type="text"
                  formControlName="quizTitle"
                  placeholder="e.g., Python Advanced Concepts"
                  class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-800 focus:outline-none focus:border-primary"
                />
              </div>

              <!-- Quiz Description -->
              <div class="md:col-span-2">
                <label class="block text-sm font-semibold mb-2">Description</label>
                <textarea
                  formControlName="quizDescription"
                  placeholder="Optional. Describe your quiz..."
                  rows="3"
                  class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-800 focus:outline-none focus:border-primary"
                ></textarea>
              </div>

              <!-- Quiz Category -->
              <div>
                <label class="block text-sm font-semibold mb-2">Category *</label>
                <select
                  formControlName="categorySlug"
                  class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-800 focus:outline-none focus:border-primary"
                >
                  <option value="">Select Category</option>
                  @for (category of categories(); track category._id) {
                    <option [value]="category.slug">{{ category.name }}</option>
                  }
                </select>
              </div>

              <!-- Data Source -->
              <div>
                <label class="block text-sm font-semibold mb-2">Data Source *</label>
                <select
                  formControlName="source"
                  (change)="onSourceChange()"
                  class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-800 focus:outline-none focus:border-primary"
                >
                  <option value="auto">Auto (Try Both)</option>
                  <option value="opentdb">Open Trivia DB</option>
                  <option value="trivia-api">The Trivia API</option>
                </select>
              </div>

              <!-- OpenTDB Category -->
              @if (showOpenTDBCategory()) {
                <div>
                  <label class="block text-sm font-semibold mb-2">OpenTDB Category</label>
                  <select
                    formControlName="opentdbCategoryId"
                    class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-800 focus:outline-none focus:border-primary"
                  >
                    <option value="">Any Category</option>
                    @for (cat of OPENTDB_CATEGORIES; track cat.id) {
                      <option [value]="cat.id">{{ cat.name }}</option>
                    }
                  </select>
                </div>
              }

              <!-- Trivia API Category -->
              @if (showTriviaAPICategory()) {
                <div>
                  <label class="block text-sm font-semibold mb-2">Trivia API Category</label>
                  <select
                    formControlName="triviaApiCategory"
                    class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-800 focus:outline-none focus:border-primary"
                  >
                    <option value="">Any Category</option>
                    @for (cat of TRIVIA_API_CATEGORIES; track cat.id) {
                      <option [value]="cat.id">{{ cat.name }}</option>
                    }
                  </select>
                </div>
              }

              <!-- Number of Questions -->
              <div class="md:col-span-2">
                <label class="block text-sm font-semibold mb-2">
                  Number of Questions: <span class="text-primary">{{ questionCount() }}</span>
                </label>
                <input
                  type="range"
                  formControlName="amount"
                  min="5"
                  max="50"
                  (change)="onAmountChange()"
                  class="w-full"
                />
                <div class="flex justify-between text-xs text-gray-600 mt-1">
                  <span>5</span>
                  <span>50</span>
                </div>
              </div>

              <!-- Difficulty -->
              <div class="md:col-span-2">
                <label class="block text-sm font-semibold mb-3">Difficulty</label>
                <div class="flex gap-3">
                  @for (diff of ['easy', 'medium', 'hard']; track diff) {
                    <button
                      type="button"
                      (click)="selectDifficulty(diff)"
                      [class.bg-primary]="criteriaForm.get('difficulty')?.value === diff"
                      [class.text-white]="criteriaForm.get('difficulty')?.value === diff"
                      [class.bg-gray-200]="criteriaForm.get('difficulty')?.value !== diff"
                      [class.dark:bg-gray-800]="criteriaForm.get('difficulty')?.value !== diff"
                      class="px-6 py-2 rounded-lg font-medium capitalize transition"
                    >
                      {{ diff }}
                    </button>
                  }
                </div>
              </div>

              <!-- Question Type -->
              <div class="md:col-span-2">
                <label class="block text-sm font-semibold mb-3">Question Type</label>
                <div class="flex gap-3">
                  @for (type of ['multiple', 'boolean', 'both']; track type) {
                    <button
                      type="button"
                      (click)="selectType(type)"
                      [class.bg-primary]="criteriaForm.get('type')?.value === type"
                      [class.text-white]="criteriaForm.get('type')?.value === type"
                      [class.bg-gray-200]="criteriaForm.get('type')?.value !== type"
                      [class.dark:bg-gray-800]="criteriaForm.get('type')?.value !== type"
                      class="px-6 py-2 rounded-lg font-medium capitalize transition"
                    >
                      {{ getTypeLabel(type) }}
                    </button>
                  }
                </div>
              </div>

              <!-- Time Limit -->
              <div>
                <label class="block text-sm font-semibold mb-2">
                  Time per Question: <span class="text-primary">{{ timePerQuestion() }}s</span>
                </label>
                <input
                  type="range"
                  formControlName="timeLimit"
                  min="15"
                  max="60"
                  (change)="onTimeLimitChange()"
                  class="w-full"
                />
              </div>

              <!-- Passing Score -->
              <div>
                <label class="block text-sm font-semibold mb-2">
                  Passing Score: <span class="text-primary">{{ passingScore() }}%</span>
                </label>
                <input
                  type="range"
                  formControlName="passingScore"
                  min="40"
                  max="100"
                  (change)="onPassingScoreChange()"
                  class="w-full"
                />
              </div>
            </div>

            <!-- Error Messages -->
            @if (criteriaForm.invalid) {
              <div class="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p class="text-sm text-red-900 dark:text-red-200">
                  Please fill in all required fields marked with *
                </p>
              </div>
            }

            <!-- Buttons -->
            <div class="mt-8 flex gap-3">
              <button
                type="button"
                routerLink="/admin/quizzes"
                class="px-6 py-2 border border-gray-300 dark:border-gray-700 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                [disabled]="criteriaForm.invalid || isLoading()"
                class="px-6 py-2 bg-primary text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
              >
                @if (isLoading()) {
                  <span>Fetching Questions...</span>
                } @else {
                  <span>Preview Questions</span>
                }
              </button>
            </div>
          </form>
        </div>
      }

      <!-- Step 2: Preview -->
      @if (currentStep() === 2) {
        <div class="space-y-4">
          <!-- Loading State -->
          @if (isLoading()) {
            <div class="text-center py-12">
              <div class="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
              <p class="mt-4 text-gray-600 dark:text-gray-400">Fetching questions from trivia APIs...</p>
              <p class="mt-2 text-sm text-gray-500 dark:text-gray-500">This may take up to 35 seconds...</p>
            </div>
          }

          <!-- Question Summary -->
          @if (!isLoading() && previewQuestions().length > 0) {
            <div class="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <p class="text-sm font-semibold text-blue-900 dark:text-blue-200">
                Fetched {{ previewQuestionCount() }} questions
                <span class="block text-xs mt-1">
                  {{ easyCount() }} Easy · {{ mediumCount() }} Medium · {{ hardCount() }} Hard · {{ mcqCount() }} MCQ ·
                  {{ trueFalseCount() }} True/False
                </span>
              </p>
            </div>
          }

          <!-- Empty State -->
          @if (!isLoading() && previewQuestions().length === 0) {
            <div class="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-12 text-center">
              <p class="text-gray-600 dark:text-gray-400 mb-4">No questions returned from trivia APIs.</p>
              <button
                type="button"
                (click)="backToStep(1)"
                class="px-6 py-2 bg-primary text-white rounded-lg font-medium hover:opacity-90"
              >
                Try Different Filters
              </button>
            </div>
          }

          <!-- Question Cards -->
          @for (question of previewQuestions(); let i = $index; track question.sourceId) {
            <div class="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-6">
              <div class="flex items-start justify-between mb-4">
                <div>
                  <span class="inline-block px-2 py-1 bg-primary/20 text-primary text-xs font-semibold rounded">
                    {{ question.type === 'mcq' ? 'MCQ' : 'True/False' }}
                  </span>
                  <span class="ml-2 inline-block px-2 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-900 dark:text-amber-200 text-xs font-semibold rounded capitalize">
                    {{ question.difficulty }}
                  </span>
                </div>
                <button
                  type="button"
                  (click)="removeQuestion(i)"
                  class="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-bold"
                >
                  ✕ Remove
                </button>
              </div>

              <p class="font-semibold mb-4">{{ i + 1 }}. {{ question.questionText }}</p>

              <div class="space-y-2 mb-4">
                @for (option of question.options; track option.text) {
                  <div
                    class="p-3 rounded-lg border-2"
                    [ngClass]="{
                      'border-green-500': option.isCorrect,
                      'bg-green-50': option.isCorrect,
                      'dark:bg-green-900/20': option.isCorrect,
                      'border-gray-300': !option.isCorrect,
                      'dark:border-gray-700': !option.isCorrect
                    }"
                  >
                    <div class="flex items-center gap-3">
                      @if (option.isCorrect) {
                        <div class="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center text-white text-sm font-bold">
                          ●
                        </div>
                      } @else {
                        <div class="w-5 h-5 rounded-full border-2 border-gray-400"></div>
                      }
                      <span [class.font-semibold]="option.isCorrect">{{ option.text }}</span>
                    </div>
                  </div>
                }
              </div>

              <p class="text-sm text-gray-600 dark:text-gray-400">💡 Points: {{ question.points }}</p>
            </div>
          }

          <!-- Buttons -->
          @if (previewQuestions().length > 0) {
            <div class="flex gap-3 pt-4">
              <button
                type="button"
                (click)="backToStep(1)"
                class="px-6 py-2 border border-gray-300 dark:border-gray-700 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                ← Back to Criteria
              </button>
              <button
                type="button"
                (click)="previewQuestionsClick()"
                [disabled]="isLoading()"
                class="px-6 py-2 border border-primary text-primary rounded-lg font-medium hover:bg-primary/10"
              >
                Fetch More Questions
              </button>
              <button
                type="button"
                (click)="nextStep(3)"
                class="ml-auto px-6 py-2 bg-primary text-white rounded-lg font-medium hover:opacity-90"
              >
                Save & Continue →
              </button>
            </div>
          }
        </div>
      }

      <!-- Step 3: Review & Publish -->
      @if (currentStep() === 3) {
        <div class="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-6">
          <form [formGroup]="reviewForm" (ngSubmit)="publishQuiz()">
            <!-- Quiz Summary -->
            <div class="mb-8 p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 class="text-xl font-semibold mb-4">Quiz Summary</h3>
              <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p class="text-gray-600 dark:text-gray-400 text-sm">Title</p>
                  <p class="font-semibold">{{ criteriaForm.get('quizTitle')?.value }}</p>
                </div>
                <div>
                  <p class="text-gray-600 dark:text-gray-400 text-sm">Category</p>
                  <p class="font-semibold">{{ getCategoryName(criteriaForm.get('categorySlug')?.value) }}</p>
                </div>
                <div>
                  <p class="text-gray-600 dark:text-gray-400 text-sm">Questions</p>
                  <p class="font-semibold">{{ previewQuestionCount() }}</p>
                </div>
                <div>
                  <p class="text-gray-600 dark:text-gray-400 text-sm">Difficulty</p>
                  <p class="font-semibold capitalize">{{ criteriaForm.get('difficulty')?.value }}</p>
                </div>
              </div>
            </div>

            <!-- Publish Options -->
            <div class="mb-8">
              <label class="block text-sm font-semibold mb-4">Publish Options</label>
              <div class="space-y-3">
                <div class="flex items-center gap-3">
                  <input
                    type="radio"
                    id="draft"
                    value="draft"
                    formControlName="publishMode"
                    class="w-4 h-4 cursor-pointer"
                  />
                  <label for="draft" class="cursor-pointer flex-1">
                    <p class="font-semibold">Save as Draft</p>
                    <p class="text-sm text-gray-600 dark:text-gray-400">Edit and review before publishing</p>
                  </label>
                </div>

                <div class="flex items-center gap-3">
                  <input
                    type="radio"
                    id="published"
                    value="published"
                    formControlName="publishMode"
                    class="w-4 h-4 cursor-pointer"
                  />
                  <label for="published" class="cursor-pointer flex-1">
                    <p class="font-semibold">Publish Now</p>
                    <p class="text-sm text-gray-600 dark:text-gray-400">Immediately visible to users</p>
                  </label>
                </div>
              </div>
            </div>

            <!-- Buttons -->
            <div class="flex gap-3">
              <button
                type="button"
                (click)="backToStep(2)"
                class="px-6 py-2 border border-gray-300 dark:border-gray-700 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                ← Back to Preview
              </button>
              <button
                type="button"
                routerLink="/admin/quizzes"
                class="px-6 py-2 border border-gray-300 dark:border-gray-700 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                [disabled]="isLoading()"
                class="ml-auto px-6 py-2 bg-primary text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
              >
                @if (isLoading()) {
                  <span>Creating Quiz...</span>
                } @else {
                  <span>Save Quiz</span>
                }
              </button>
            </div>
          </form>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class QuizGeneratorComponent implements OnInit {
  private fb = inject(FormBuilder);
  private triviaService = inject(TriviaImportService);
  private adminService = inject(AdminService);
  private toast = inject(ToastService);
  private loading = inject(LoadingService);
  private router = inject(Router);

  currentStep = signal(1);
  isLoading = signal(false);
  categories = signal<any[]>([]);
  previewQuestions = signal<NormalizedQuestion[]>([]);
  amountValue = signal(10);
  timeLimitValue = signal(30);
  passingScoreValue = signal(60);

  readonly OPENTDB_CATEGORIES = OPENTDB_CATEGORIES;
  readonly TRIVIA_API_CATEGORIES = TRIVIA_API_CATEGORIES;

  criteriaForm: FormGroup;
  reviewForm: FormGroup;

  showOpenTDBCategory = computed(() => {
    const source = this.criteriaForm?.get('source')?.value;
    return source === 'opentdb' || source === 'auto';
  });

  showTriviaAPICategory = computed(() => {
    const source = this.criteriaForm?.get('source')?.value;
    return source === 'trivia-api' || source === 'auto';
  });

  questionCount = computed(() => this.amountValue());
  timePerQuestion = computed(() => this.timeLimitValue());
  passingScore = computed(() => this.passingScoreValue());

  previewQuestionCount = computed(() => this.previewQuestions().length);
  easyCount = computed(() => this.previewQuestions().filter((q) => q.difficulty === 'easy').length);
  mediumCount = computed(() => this.previewQuestions().filter((q) => q.difficulty === 'medium').length);
  hardCount = computed(() => this.previewQuestions().filter((q) => q.difficulty === 'hard').length);
  mcqCount = computed(() => this.previewQuestions().filter((q) => q.type === 'mcq').length);
  trueFalseCount = computed(() => this.previewQuestions().filter((q) => q.type === 'true-false').length);

  constructor() {
    this.criteriaForm = this.fb.group({
      quizTitle: ['', Validators.required],
      quizDescription: [''],
      categorySlug: ['', Validators.required],
      source: ['auto', Validators.required],
      opentdbCategoryId: [null],
      triviaApiCategory: [null],
      amount: [10, [Validators.required, Validators.min(5), Validators.max(50)]],
      difficulty: ['medium', Validators.required],
      type: ['multiple', Validators.required],
      timeLimit: [30],
      passingScore: [60],
    });

    this.reviewForm = this.fb.group({
      publishMode: ['draft', Validators.required],
    });
  }

  ngOnInit() {
    this.adminService.getCategories().subscribe((res: any) => {
      this.categories.set(res.data.categories);
    });
  }

  onSourceChange() {
    const source = this.criteriaForm.get('source')?.value;
    if (source === 'opentdb') {
      this.criteriaForm.patchValue({ triviaApiCategory: null });
    } else if (source === 'trivia-api') {
      this.criteriaForm.patchValue({ opentdbCategoryId: null });
    }
  }

  selectDifficulty(difficulty: string) {
    this.criteriaForm.patchValue({ difficulty });
  }

  selectType(type: string) {
    this.criteriaForm.patchValue({ type });
  }

  onAmountChange() {
    const value = this.criteriaForm.get('amount')?.value || 10;
    this.amountValue.set(Number(value));
  }

  onTimeLimitChange() {
    const value = this.criteriaForm.get('timeLimit')?.value || 30;
    this.timeLimitValue.set(Number(value));
  }

  onPassingScoreChange() {
    const value = this.criteriaForm.get('passingScore')?.value || 60;
    this.passingScoreValue.set(Number(value));
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      multiple: 'Multiple Choice',
      boolean: 'True/False',
      both: 'Both',
    };
    return labels[type];
  }

  getCategoryName(slug: string): string {
    return this.categories().find((c) => c.slug === slug)?.name || '';
  }

  private getOpentDBCategoryId(): number | undefined {
    const slug = this.criteriaForm.get('categorySlug')?.value;
    return this.OPENTDB_CATEGORIES.find((category) => category.slug === slug)?.id;
  }

  private getTriviaApiCategory(): string | undefined {
    const slug = this.criteriaForm.get('categorySlug')?.value;
    return this.TRIVIA_API_CATEGORIES.find((category) => category.slug === slug)?.id;
  }

  private buildImportCriteria(): ImportCriteria {
    const source = this.criteriaForm.get('source')?.value || 'auto';
    const categorySlug = this.criteriaForm.get('categorySlug')?.value;
    const explicitOpentdbCategory = this.criteriaForm.get('opentdbCategoryId')?.value;
    const explicitTriviaApiCategory = this.criteriaForm.get('triviaApiCategory')?.value;

    return {
      source,
      amount: Number(this.criteriaForm.get('amount')?.value) || 10,
      difficulty: this.criteriaForm.get('difficulty')?.value || 'medium',
      type: this.criteriaForm.get('type')?.value || 'multiple',
      opentdbCategoryId: explicitOpentdbCategory || (categorySlug ? this.getOpentDBCategoryId() : undefined),
      triviaApiCategory: explicitTriviaApiCategory || (categorySlug ? this.getTriviaApiCategory() : undefined),
      categorySlug,
    };
  }

  previewQuestionsClick() {
    if (this.criteriaForm.invalid) {
      this.toast.show('Please fill in all required fields', 'error');
      return;
    }

    this.isLoading.set(true);
    const criteria = this.buildImportCriteria();

    console.log('🚀 Sending preview request with criteria:', criteria);

    this.triviaService.preview(criteria).subscribe({
      next: (response) => {
        console.log('✅ Preview response:', response);
        if (response.data && response.data.questions) {
          this.previewQuestions.set(response.data.questions);
          this.currentStep.set(2);
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('❌ Preview error:', err);
        const errorMsg = err.error?.error || err.message || 'Failed to fetch questions';
        this.toast.show(errorMsg, 'error');
        this.isLoading.set(false);
      },
    });
  }

  removeQuestion(index: number) {
    const questions = this.previewQuestions();
    this.previewQuestions.set(questions.filter((_, i) => i !== index));
  }

  backToStep(step: number) {
    this.currentStep.set(step);
  }

  nextStep(step: number) {
    if (this.previewQuestions().length === 0) {
      this.toast.show('No questions to continue', 'error');
      return;
    }
    this.currentStep.set(step);
  }

  publishQuiz() {
    this.isLoading.set(true);
    const criteria = this.buildImportCriteria();
    const publishMode = this.reviewForm.get('publishMode')?.value || 'draft';

    const dto: GenerateQuizDto = {
      quizTitle: this.criteriaForm.get('quizTitle')?.value,
      quizDescription: this.criteriaForm.get('quizDescription')?.value,
      categorySlug: criteria.categorySlug || '',
      source: criteria.source,
      amount: this.previewQuestions().length,
      difficulty: criteria.difficulty,
      type: criteria.type,
      opentdbCategoryId: criteria.opentdbCategoryId,
      triviaApiCategory: criteria.triviaApiCategory,
      timeLimit: this.criteriaForm.get('timeLimit')?.value,
      passingScore: this.criteriaForm.get('passingScore')?.value,
      publishMode,
    };

    const generatedQuiz = (dto as any);
    generatedQuiz.skipFetch = true;
    generatedQuiz.questions = this.previewQuestions();

    this.triviaService.generateQuiz(generatedQuiz).subscribe({
      next: (response) => {
        this.toast.show(`Quiz '${response.data.quiz.title}' created successfully!`, 'success');
        this.isLoading.set(false);
        this.router.navigate(['/admin/quizzes', response.data.quiz._id]);
      },
      error: (err) => {
        this.toast.show(err.error?.error || 'Failed to create quiz', 'error');
        this.isLoading.set(false);
      },
    });
  }
}
