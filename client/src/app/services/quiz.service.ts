import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface QuizListItem {
  _id: string;
  title: string;
  slug: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  category: { name: string; slug: string; icon: string; color: string };
  playCount: number;
  avgRating: number;
  isFeatured: boolean;
}

export interface QuizDetail extends QuizListItem {
  timeLimit: number;
  passingScore: number;
  questions: Array<{
    _id: string;
    text: string;
    type: 'mcq' | 'true-false' | 'multi-select';
    options: Array<{ text: string }>; // no isCorrect
    explanation?: string;
    points: number;
    order: number;
  }>;
}

export interface Pagination<T> {
  items: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class QuizService {
  private http = inject(HttpClient);

  getQuizzes(
    page = 1,
    limit = 12,
    category?: string,
    difficulty?: string,
    q?: string
  ): Observable<ApiResponse<{ quizzes: QuizListItem[]; pagination: Pagination<QuizListItem>['pagination'] }>> {
    let params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    if (category) params = params.set('category', category);
    if (difficulty) params = params.set('difficulty', difficulty);
    if (q) params = params.set('q', q);

    return this.http.get<ApiResponse<{ quizzes: QuizListItem[]; pagination: Pagination<QuizListItem>['pagination'] }>>(
      `${environment.apiUrl}/quizzes`,
      { params }
    );
  }

  getFeatured(): Observable<{ success: boolean; data: { quizzes: QuizListItem[] } }> {
    return this.http.get<{ success: boolean; data: { quizzes: QuizListItem[] } }>(`${environment.apiUrl}/quizzes/featured`);
  }

  getBySlug(slug: string): Observable<ApiResponse<{ quiz: QuizDetail }>> {
    return this.http.get<ApiResponse<{ quiz: QuizDetail }>>(`${environment.apiUrl}/quizzes/${slug}`);
  }

  submit(quizId: string, answers: Array<{ questionId: string; selected: string[]; timeTaken: number }>) {
    return this.http.post<{ success: boolean; data: { score: any } }>(
      `${environment.apiUrl}/quizzes/${quizId}/submit`,
      { answers }
    );
  }
}
