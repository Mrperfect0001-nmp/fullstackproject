import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService, QuizAdmin, Question, Category } from '../../services/admin.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin-quizzes',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="max-w-7xl mx-auto px-4 py-10">
      <!-- Quiz Editor Modal -->
      <div *ngIf="showQuizModal()" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div class="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-4xl w-full max-h-screen overflow-y-auto">
          <h2 class="text-2xl font-semibold mb-4">{{ editingQuizId() ? 'Edit' : 'Create' }} Quiz</h2>

          <!-- Quiz Form -->
          <div class="space-y-4 mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
            <div>
              <label class="block text-sm font-medium mb-1">Title</label>
              <input
                type="text"
                [(ngModel)]="quizFormData.title"
                class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2"
              />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Description</label>
              <textarea
                [(ngModel)]="quizFormData.description"
                class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 min-h-20"
              ></textarea>
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Category</label>
              <select
                [(ngModel)]="quizFormData.category"
                class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2"
              >
                <option value="">Select a category</option>
                <option *ngFor="let category of categories()" [value]="category._id">
                  {{ category.name }}
                </option>
              </select>
            </div>
            <div class="grid grid-cols-3 gap-4">
              <div>
                <label class="block text-sm font-medium mb-1">Difficulty</label>
                <select
                  [(ngModel)]="quizFormData.difficulty"
                  class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium mb-1">Time Limit (min)</label>
                <input
                  type="number"
                  [(ngModel)]="quizFormData.timeLimit"
                  class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2"
                />
              </div>
              <div>
                <label class="block text-sm font-medium mb-1">Passing Score (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  [(ngModel)]="quizFormData.passingScore"
                  class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2"
                />
              </div>
            </div>
            <div class="flex gap-4">
              <label class="flex items-center gap-2">
                <input type="checkbox" [(ngModel)]="quizFormData.isPublished" />
                <span class="text-sm">Published</span>
              </label>
              <label class="flex items-center gap-2">
                <input type="checkbox" [(ngModel)]="quizFormData.isFeatured" />
                <span class="text-sm">Featured</span>
              </label>
            </div>
          </div>

          <!-- Questions Management -->
          <div class="mb-6">
            <div class="flex justify-between items-center mb-4">
              <h3 class="text-lg font-semibold">Questions (Max 20)</h3>
              <button
                (click)="addQuestion()"
                [disabled]="(quizQuestions() || []).length >= 20"
                class="bg-green-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                + Add Question
              </button>
            </div>

            <div class="space-y-4 max-h-96 overflow-y-auto">
              <div *ngFor="let q of quizQuestions(); let i = index" class="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div class="flex justify-between items-start mb-3">
                  <h4 class="font-semibold">Question {{ i + 1 }}</h4>
                  <button
                    (click)="removeQuestion(i)"
                    class="text-red-600 hover:underline text-sm"
                  >
                    Remove
                  </button>
                </div>

                <div class="space-y-3">
                  <div>
                    <label class="block text-sm font-medium mb-1">Question Text</label>
                    <input
                      type="text"
                      [(ngModel)]="q.text"
                      class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label class="block text-sm font-medium mb-1">Type</label>
                    <select
                      [(ngModel)]="q.type"
                      class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 text-sm"
                    >
                      <option value="mcq">Multiple Choice</option>
                      <option value="true-false">True/False</option>
                      <option value="multi-select">Multi-Select</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-sm font-medium mb-2">Options</label>
                    <div class="space-y-2">
                      <div *ngFor="let opt of q.options; let j = index" class="flex gap-2 items-center">
                        <input
                          type="text"
                          [(ngModel)]="opt.text"
                          placeholder="Option"
                          class="flex-1 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-1 text-sm"
                        />
                        <label class="flex items-center gap-1 text-sm">
                          <input type="checkbox" [(ngModel)]="opt.isCorrect" />
                          Correct
                        </label>
                        <button
                          (click)="removeOption(q, j)"
                          class="text-red-600 text-sm hover:opacity-70"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    <button
                      (click)="addOption(q)"
                      class="mt-2 text-sm text-primary hover:underline"
                    >
                      + Add Option
                    </button>
                  </div>

                  <div>
                    <label class="block text-sm font-medium mb-1">Explanation</label>
                    <textarea
                      [(ngModel)]="q.explanation"
                      placeholder="Explain the correct answer"
                      class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 min-h-12 text-sm"
                    ></textarea>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="flex gap-3 justify-end border-t border-gray-200 dark:border-gray-700 pt-4">
            <button
              (click)="closeQuizModal()"
              class="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              (click)="saveQuiz()"
              class="px-4 py-2 rounded-xl bg-primary text-white hover:opacity-90"
            >
              {{ editingQuizId() ? 'Update' : 'Create' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Main Header -->
      <div class="flex justify-between items-center mb-8">
        <div>
          <h1 class="text-3xl font-semibold mb-2">Manage Quizzes</h1>
          <p class="text-gray-600 dark:text-gray-400">Create, edit, and delete quizzes</p>
        </div>
        <button
          (click)="openCreateQuizModal()"
          class="bg-primary text-white rounded-xl px-6 py-2 font-medium hover:opacity-90"
        >
          + New Quiz
        </button>
      </div>

      <!-- Quizzes List -->
      <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead>
              <tr class="border-b border-gray-200 dark:border-gray-700">
                <th class="text-left py-3 px-4 text-sm font-semibold">Title</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Difficulty</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Published</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Questions</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let quiz of quizzes()" class="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800">
                <td class="py-3 px-4">
                  <div class="font-medium">{{ quiz.title }}</div>
                  <div class="text-xs text-gray-500">{{ quiz.slug }}</div>
                </td>
                <td class="py-3 px-4 text-sm capitalize">{{ quiz.difficulty }}</td>
                <td class="py-3 px-4 text-sm">
                  <span *ngIf="quiz.isPublished" class="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 px-2 py-1 rounded text-xs">
                    Published
                  </span>
                  <span *ngIf="!quiz.isPublished" class="bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200 px-2 py-1 rounded text-xs">
                    Draft
                  </span>
                </td>
                <td class="py-3 px-4 text-sm">{{ quiz.questions.length || 0 }}</td>
                <td class="py-3 px-4 text-sm">
                  <button
                    (click)="editQuiz(quiz)"
                    class="text-primary hover:underline mr-3"
                  >
                    Edit
                  </button>
                  <button
                    (click)="deleteQuiz(quiz._id)"
                    class="text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class AdminQuizzesComponent implements OnInit {
  quizzes = signal<QuizAdmin[]>([]);
  categories = signal<Category[]>([]);
  showQuizModal = signal(false);
  editingQuizId = signal<string | null>(null);
  quizFormData: Partial<QuizAdmin> = {};
  quizQuestions = signal<any[]>([]);

  constructor(private adminService: AdminService, private toast: ToastService) {}

  ngOnInit(): void {
    this.loadQuizzes();
    this.loadCategories();
  }

  loadQuizzes(): void {
    this.adminService.getQuizzes().subscribe({
      next: (res) => {
        this.quizzes.set(res.data.quizzes || []);
      },
      error: () => {
        this.toast.show('Failed to load quizzes', 'error');
      },
    });
  }

  loadCategories(): void {
    this.adminService.getCategories().subscribe({
      next: (res) => {
        this.categories.set(res.data.categories || []);
      },
      error: () => {
        this.toast.show('Failed to load categories', 'error');
      },
    });
  }

  openCreateQuizModal(): void {
    this.quizFormData = {};
    this.quizQuestions.set([]);
    this.editingQuizId.set(null);
    this.showQuizModal.set(true);
  }

  editQuiz(quiz: QuizAdmin): void {
    this.quizFormData = { ...quiz };
    this.editingQuizId.set(quiz._id);
    this.quizQuestions.set(
      Array.isArray(quiz.questions)
        ? quiz.questions.map((q: any) => ({
            text: q.text || '',
            type: q.type || 'mcq',
            options: q.options || [{ text: '', isCorrect: false }],
            explanation: q.explanation || '',
            points: q.points || 10,
          }))
        : [{ text: '', type: 'mcq', options: [{ text: '', isCorrect: false }], explanation: '', points: 10 }]
    );
    this.showQuizModal.set(true);
  }

  closeQuizModal(): void {
    this.showQuizModal.set(false);
    this.quizFormData = {};
    this.quizQuestions.set([]);
    this.editingQuizId.set(null);
  }

  addQuestion(): void {
    const questions = this.quizQuestions();
    if (questions.length < 20) {
      this.quizQuestions.set([
        ...questions,
        {
          text: '',
          type: 'mcq',
          options: [
            { text: '', isCorrect: false },
            { text: '', isCorrect: false },
          ],
          explanation: '',
          points: 10,
        },
      ]);
    }
  }

  removeQuestion(index: number): void {
    const questions = this.quizQuestions();
    this.quizQuestions.set(questions.filter((_, i) => i !== index));
  }

  addOption(question: any): void {
    if (!question.options) question.options = [];
    question.options.push({ text: '', isCorrect: false });
  }

  removeOption(question: any, index: number): void {
    if (question.options) {
      question.options = question.options.filter((_: any, i: number) => i !== index);
    }
  }

  saveQuiz(): void {
    if (!this.quizFormData.title || !this.quizFormData.description || !this.quizFormData.category) {
      this.toast.show('Please fill in all required fields', 'error');
      return;
    }

    if (this.quizQuestions().length === 0) {
      this.toast.show('Please add at least one question', 'error');
      return;
    }

    const allValid = this.quizQuestions().every((q) => {
      if (!q.text) return false;
      if (!q.options || q.options.length === 0) return false;
      if (q.options.length < 2) return false;
      return q.options.some((o: any) => o.isCorrect && o.text);
    });

    if (!allValid) {
      this.toast.show('Each question must have text, at least 2 options, and a marked correct answer', 'error');
      return;
    }

    // Generate slug from title
    this.quizFormData.slug = this.slugify(this.quizFormData.title);
    this.quizFormData.questions = this.quizQuestions();

    const id = this.editingQuizId();
    if (id) {
      this.adminService.updateQuiz(id, this.quizFormData).subscribe({
        next: (res: any) => {
          this.toast.show('Quiz updated successfully', 'success');
          this.loadQuizzes();
          this.closeQuizModal();
        },
        error: () => {
          this.toast.show('Failed to update quiz', 'error');
        },
      });
    } else {
      this.adminService.createQuiz(this.quizFormData).subscribe({
        next: () => {
          this.toast.show('Quiz created successfully', 'success');
          this.loadQuizzes();
          this.closeQuizModal();
        },
        error: () => {
          this.toast.show('Failed to create quiz', 'error');
        },
      });
    }
  }

  deleteQuiz(id: string): void {
    if (!confirm('Are you sure you want to delete this quiz?')) return;

    this.adminService.deleteQuiz(id).subscribe({
      next: () => {
        this.toast.show('Quiz deleted successfully', 'success');
        this.loadQuizzes();
      },
      error: () => {
        this.toast.show('Failed to delete quiz', 'error');
      },
    });
  }

  private slugify(value: string): string {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 75);
  }
}
