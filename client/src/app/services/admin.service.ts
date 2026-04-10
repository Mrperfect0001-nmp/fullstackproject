import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface DashboardData {
  totals: {
    totalUsers: number;
    totalQuizzes: number;
    totalScores: number;
    totalCategories: number;
  };
  playsByDay: Array<{ _id: string; plays: number }>;
  quizzesByCategory: Array<{ slug: string; name: string; quizzes: number }>;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  isActive: boolean;
  quizCount: number;
}

export interface Question {
  _id: string;
  quiz: string;
  text: string;
  type: 'mcq' | 'true-false' | 'multi-select';
  options: Array<{ text: string; isCorrect: boolean }>;
  explanation?: string;
  points: number;
  order: number;
}

export interface QuizAdmin {
  _id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimit: number;
  passingScore: number;
  questions: Array<string | Question>;
  createdBy: string;
  isPublished: boolean;
  isFeatured: boolean;
  playCount: number;
  avgRating: number;
}

export interface AchievementRecord {
  id: string;
  name: string;
  description: string;
  icon: string;
  points: number;
  earnedAt: string;
}

export interface User {
  _id: string;
  username: string;
  email: string;
  role: 'user' | 'admin' | 'moderator';
  stats: { totalPoints: number; totalQuizzes: number; avgScore: number; streak: number };
  achievements: AchievementRecord[];
  isActive: boolean;
  createdAt: Date;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);

  // Dashboard
  getDashboard(): Observable<{ success: boolean; data: DashboardData }> {
    return this.http.get<{ success: boolean; data: DashboardData }>(
      `${environment.apiUrl}/admin/dashboard`
    );
  }

  // Users
  getUsers(page = 1, limit = 20): Observable<{ success: boolean; data: { users: User[]; pagination: any } }> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<{ success: boolean; data: { users: User[]; pagination: any } }>(
      `${environment.apiUrl}/admin/users`,
      { params }
    );
  }

  updateUser(
    id: string,
    data: Partial<User>
  ): Observable<{ success: boolean; data: { user: User } }> {
    return this.http.put<{ success: boolean; data: { user: User } }>(
      `${environment.apiUrl}/admin/users/${id}`,
      data
    );
  }

  deleteUser(id: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${environment.apiUrl}/admin/users/${id}`);
  }

  // Categories
  getCategories(
    page = 1,
    limit = 20
  ): Observable<{ success: boolean; data: { categories: Category[]; pagination: any } }> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<{ success: boolean; data: { categories: Category[]; pagination: any } }>(
      `${environment.apiUrl}/admin/categories`,
      { params }
    );
  }

  createCategory(data: Partial<Category>): Observable<{ success: boolean; data: { category: Category } }> {
    return this.http.post<{ success: boolean; data: { category: Category } }>(
      `${environment.apiUrl}/admin/categories`,
      data
    );
  }

  updateCategory(
    id: string,
    data: Partial<Category>
  ): Observable<{ success: boolean; data: { category: Category } }> {
    return this.http.put<{ success: boolean; data: { category: Category } }>(
      `${environment.apiUrl}/admin/categories/${id}`,
      data
    );
  }

  deleteCategory(id: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${environment.apiUrl}/admin/categories/${id}`);
  }

  // Quizzes
  getQuizzes(
    page = 1,
    limit = 20
  ): Observable<{ success: boolean; data: { quizzes: QuizAdmin[]; pagination: any } }> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<{ success: boolean; data: { quizzes: QuizAdmin[]; pagination: any } }>(
      `${environment.apiUrl}/admin/quizzes`,
      { params }
    );
  }

  createQuiz(data: Partial<QuizAdmin>): Observable<{ success: boolean; data: { quiz: QuizAdmin } }> {
    return this.http.post<{ success: boolean; data: { quiz: QuizAdmin } }>(
      `${environment.apiUrl}/admin/quizzes`,
      data
    );
  }

  updateQuiz(
    id: string,
    data: Partial<QuizAdmin>
  ): Observable<{ success: boolean; data: { quiz: QuizAdmin } }> {
    return this.http.put<{ success: boolean; data: { quiz: QuizAdmin } }>(
      `${environment.apiUrl}/admin/quizzes/${id}`,
      data
    );
  }

  deleteQuiz(id: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${environment.apiUrl}/admin/quizzes/${id}`);
  }

  // Questions
  getQuestions(
    quizId: string,
    page = 1,
    limit = 20
  ): Observable<{ success: boolean; data: { questions: Question[]; pagination: any } }> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<{ success: boolean; data: { questions: Question[]; pagination: any } }>(
      `${environment.apiUrl}/admin/quizzes/${quizId}/questions`,
      { params }
    );
  }

  createQuestion(quizId: string, data: Partial<Question>): Observable<{ success: boolean; data: { question: Question } }> {
    return this.http.post<{ success: boolean; data: { question: Question } }>(
      `${environment.apiUrl}/admin/quizzes/${quizId}/questions`,
      data
    );
  }

  updateQuestion(
    id: string,
    data: Partial<Question>
  ): Observable<{ success: boolean; data: { question: Question } }> {
    return this.http.put<{ success: boolean; data: { question: Question } }>(
      `${environment.apiUrl}/admin/questions/${id}`,
      data
    );
  }

  deleteQuestion(id: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${environment.apiUrl}/admin/questions/${id}`);
  }
}
