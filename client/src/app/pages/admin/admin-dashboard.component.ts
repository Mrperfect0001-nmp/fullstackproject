import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AdminService, DashboardData } from '../../services/admin.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="max-w-7xl mx-auto px-4 py-10">
      <div class="flex items-center gap-3 mb-8">
        <button
          (click)="goBack()"
          class="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          ← Back
        </button>
        <div>
          <h1 class="text-3xl font-semibold">Admin Dashboard</h1>
          <p class="text-gray-600 dark:text-gray-400">Manage quizzes, users, and categories</p>
        </div>
      </div>

      <ng-container *ngIf="data() as dashboard; else loading">
        <!-- Stats Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <div class="text-sm text-gray-600 dark:text-gray-400 mb-2">Total Users</div>
            <div class="text-3xl font-bold">{{ dashboard.totals.totalUsers }}</div>
          </div>

          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <div class="text-sm text-gray-600 dark:text-gray-400 mb-2">Total Quizzes</div>
            <div class="text-3xl font-bold">{{ dashboard.totals.totalQuizzes }}</div>
          </div>

          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <div class="text-sm text-gray-600 dark:text-gray-400 mb-2">Quiz Attempts</div>
            <div class="text-3xl font-bold">{{ dashboard.totals.totalScores }}</div>
          </div>

          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <div class="text-sm text-gray-600 dark:text-gray-400 mb-2">Categories</div>
            <div class="text-3xl font-bold">{{ dashboard.totals.totalCategories }}</div>
          </div>
        </div>

        <!-- Management Sections -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <!-- Quizzes -->
          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <h2 class="text-xl font-semibold mb-4">Manage Quizzes</h2>
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-4">Create, edit, and delete quizzes</p>
            <a
              routerLink="/admin/quizzes"
              class="inline-block bg-primary text-white rounded-xl px-4 py-2 text-sm font-medium hover:opacity-90"
            >
              Manage Quizzes
            </a>
          </div>

          <!-- Auto-Generate Quiz -->
          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <h2 class="text-xl font-semibold mb-4">⚡ Auto-Generate Quiz</h2>
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-4">Create quizzes instantly from free trivia APIs</p>
            <a
              routerLink="/admin/quiz-generator"
              class="inline-block bg-emerald-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:opacity-90"
            >
              Generate Quiz
            </a>
          </div>

          <!-- Categories -->
          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <h2 class="text-xl font-semibold mb-4">Manage Categories</h2>
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-4">Create and organize categories</p>
            <a
              routerLink="/admin/categories"
              class="inline-block bg-primary text-white rounded-xl px-4 py-2 text-sm font-medium hover:opacity-90"
            >
              Manage Categories
            </a>
          </div>

          <!-- Users -->
          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <h2 class="text-xl font-semibold mb-4">Manage Users</h2>
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-4">View and manage user accounts</p>
            <a
              routerLink="/admin/users"
              class="inline-block bg-primary text-white rounded-xl px-4 py-2 text-sm font-medium hover:opacity-90"
            >
              Manage Users
            </a>
          </div>

          <!-- Quick Stats -->
          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
            <h2 class="text-xl font-semibold mb-4">Top Categories</h2>
            <div class="space-y-2">
              <div *ngFor="let cat of dashboard.quizzesByCategory.slice(0, 5)" class="flex justify-between text-sm">
                <span>{{ cat.name }}</span>
                <span class="font-medium">{{ cat.quizzes }} quizzes</span>
              </div>
            </div>
          </div>
        </div>
      </ng-container>

      <ng-template #loading>
        <div class="text-center py-10">Loading dashboard...</div>
      </ng-template>
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  data = signal<DashboardData | null>(null);

  constructor(private adminService: AdminService, private toast: ToastService, private router: Router) {}

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.adminService.getDashboard().subscribe({
      next: (res: any) => {
        this.data.set(res.data);
      },
      error: () => {
        this.toast.show('Failed to load dashboard', 'error');
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/']);
  }
}
