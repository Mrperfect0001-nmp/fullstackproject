import { CommonModule } from '@angular/common';
import { Component, signal, computed, OnDestroy } from '@angular/core';
import { LeaderboardService, LeaderboardEntry } from '../services/leaderboard.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-leaderboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-6xl mx-auto px-4 py-10">
      <h1 class="text-2xl font-semibold mb-6">Leaderboard</h1>

      @if (currentUser()) {
        <div class="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl p-6 mb-6">
          <h2 class="text-lg font-semibold mb-4">Your Progress</h2>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p class="text-gray-600 dark:text-gray-400 text-sm">Total Points</p>
              <p class="text-2xl font-bold">{{ currentUser()?.stats?.totalPoints || 0 }}</p>
            </div>
            <div>
              <p class="text-gray-600 dark:text-gray-400 text-sm">Quizzes Taken</p>
              <p class="text-2xl font-bold">{{ currentUser()?.stats?.totalQuizzes || 0 }}</p>
            </div>
            <div>
              <p class="text-gray-600 dark:text-gray-400 text-sm">Average Score</p>
              <p class="text-2xl font-bold">{{ currentUser()?.stats?.avgScore?.toFixed(1) || '0.0' }}%</p>
            </div>
            <div>
              <p class="text-gray-600 dark:text-gray-400 text-sm">Current Streak</p>
              <p class="text-2xl font-bold">{{ currentUser()?.stats?.streak || 0 }}</p>
            </div>
          </div>
          @if (userRank()) {
            <p class="mt-4 text-sm text-gray-600 dark:text-gray-400">
              Your rank: <strong>{{ userRank() }}</strong> in {{ tab() === 'global' ? 'global' : 'weekly' }} leaderboard
            </p>
          }
        </div>
      }

      <div class="flex flex-col md:flex-row gap-4 mb-6">
        <button
          type="button"
          class="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700"
          [class.bg-primary]="tab() === 'global'"
          [class.text-white]="tab() === 'global'"
          (click)="setTab('global')"
        >
          Global
        </button>
        <button
          type="button"
          class="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700"
          [class.bg-primary]="tab() === 'weekly'"
          [class.text-white]="tab() === 'weekly'"
          (click)="setTab('weekly')"
        >
          Weekly
        </button>
      </div>

      <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
        <table class="w-full text-left">
          <thead>
            <tr class="text-sm text-gray-500 dark:text-gray-400">
              <th class="py-2">#</th>
              <th class="py-2">User</th>
              <th class="py-2">Points</th>
            </tr>
          </thead>
          <tbody>
            <tr
              *ngFor="let item of leaderboard(); let i = index"
              class="border-t border-gray-100 dark:border-gray-800"
            >
              <td class="py-3">{{ i + 1 }}</td>
              <td class="py-3">{{ item.username }}</td>
              <td class="py-3">{{ item.points }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class LeaderboardComponent implements OnDestroy {
  tab = signal<'global' | 'weekly'>('global');
  leaderboard = signal<LeaderboardEntry[]>([]);
  loading = signal(false);
  currentUser = this.auth.currentUser;
  private pollInterval: ReturnType<typeof setInterval> | null = null;
  private userRefreshInterval: ReturnType<typeof setInterval> | null = null;
  userRank = computed(() => {
    try {
      const user = this.currentUser();
      const board = this.leaderboard();
      if (!user || !board || board.length === 0) return null;
      const index = board.findIndex(item => item?.username === user.username);
      return index >= 0 ? index + 1 : null;
    } catch (e) {
      return null;
    }
  });

  constructor(private service: LeaderboardService, private auth: AuthService) {
    // Load leaderboard data immediately
    this.load();
    
    // Refresh user data in parallel (in case stats were updated from quiz)
    this.auth.refreshCurrentUser().subscribe();
    
    // Start polling for updates
    this.startPolling();
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  private startPolling(): void {
    // Poll for leaderboard updates every 15 seconds
    this.pollInterval = setInterval(() => {
      this.load();
    }, 15000);
    
    // Refresh user stats less frequently (every 30 seconds)
    this.userRefreshInterval = setInterval(() => {
      this.auth.refreshCurrentUser().subscribe();
    }, 30000);
  }

  private stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    if (this.userRefreshInterval) {
      clearInterval(this.userRefreshInterval);
      this.userRefreshInterval = null;
    }
  }

  setTab(next: 'global' | 'weekly'): void {
    this.tab.set(next);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const obs = this.tab() === 'global' ? this.service.getGlobal() : this.service.getWeekly();
    obs.subscribe({
      next: (res) => {
        this.leaderboard.set(res.leaderboard);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }
}
