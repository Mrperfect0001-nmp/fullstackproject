import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="max-w-4xl mx-auto px-4 py-10">
      <button class="text-sm text-primary hover:underline mb-6" routerLink="/">
        ← Back home
      </button>

      <ng-container *ngIf="result(); else loading">
        <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-8 shadow-sm">
          <h1 class="text-2xl font-semibold mb-4">Quiz Results</h1>
          <p class="mb-2">Score: <strong>{{ result().totalScore }}</strong></p>
          <p class="mb-2">Percentage: <strong>{{ result().percentage }}%</strong></p>
          <p class="mb-6">Passed: <strong>{{ result().isPassed ? 'Yes' : 'No' }}</strong></p>

          <div class="grid gap-4">
            <div
              *ngFor="let answer of result().answers"
              class="p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950"
            >
              <div class="font-medium">Question: {{ answer.questionText || answer.questionId }}</div>
              <div>Selected: {{ answer.selected.join(', ') }}</div>
              <div>Correct: {{ answer.isCorrect }}</div>
              <div>Time taken: {{ answer.timeTaken }}s</div>
            </div>
          </div>
        </div>
      </ng-container>

      <ng-template #loading>
        <div class="text-center py-10">Loading results...</div>
      </ng-template>
    </div>
  `,
})
export class ResultsComponent {
  result = signal<any | null>(null);

  constructor(private route: ActivatedRoute, private http: HttpClient) {
    const id = this.route.snapshot.paramMap.get('scoreId');
    if (id) {
      this.http
        .get<{ success: boolean; data: { score: any } }>(`${environment.apiUrl}/scores/${id}`)
        .subscribe((res) => this.result.set(res.data.score));
    }
  }
}
