import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-5xl mx-auto px-4 py-10">
      <div class="flex items-center gap-3 mb-6">
        <button
          (click)="goBack()"
          class="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          ← Back
        </button>
        <h1 class="text-2xl font-semibold">Your Profile</h1>
      </div>
      <ng-container *ngIf="profile(); else loading">
        <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-8 shadow-sm">
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 class="text-xl font-semibold">{{ profile().user.username }}</h2>
              <button
                (click)="showEmail = !showEmail"
                class="text-sm text-gray-600 dark:text-gray-300 hover:text-primary transition"
              >
                {{ showEmail ? profile().user.email : '••••••••••@••••••' }} (click to reveal)
              </button>
            </div>
            <div class="text-sm text-gray-500">Total Points: {{ profile().user.stats.totalPoints }}</div>
          </div>

          <div class="mt-8 grid gap-4 md:grid-cols-2">
            <div class="bg-gray-50 dark:bg-gray-950 rounded-xl p-4">
              <h3 class="font-semibold mb-2">Achievements</h3>
              <ul class="space-y-2">
                <li *ngFor="let a of profile().user.achievements" class="text-sm">
                  {{ a.icon }} {{ a.name }}
                </li>
              </ul>
            </div>
            <div class="bg-gray-50 dark:bg-gray-950 rounded-xl p-4">
              <h3 class="font-semibold mb-2">Recent Activity</h3>
              <ul class="space-y-2">
                <li *ngFor="let score of profile().recentScores" class="text-sm">
                  {{ score.quiz.title }} - {{ score.percentage }}% ({{ score.isPassed ? 'Passed' : 'Failed' }})
                </li>
              </ul>
            </div>
          </div>
        </div>
      </ng-container>

      <ng-template #loading>
        <div class="text-center py-10">Loading profile...</div>
      </ng-template>
    </div>
  `,
})
export class ProfileComponent {
  profile = signal<any | null>(null);
  showEmail = false;

  constructor(private http: HttpClient, private router: Router) {
    this.http.get<{ success: boolean; data: any }>(`${environment.apiUrl}/users/profile`).subscribe((res) => {
      this.profile.set(res.data);
    });
  }

  goBack(): void {
    this.router.navigate(['/']);
  }
}
