import { inject, Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Router } from '@angular/router';
import { tap, catchError, map } from 'rxjs/operators';
import { Observable, of } from 'rxjs';

export interface User {
  _id: string;
  username: string;
  email: string;
  role: 'user' | 'moderator' | 'admin';
  avatar?: string;
  stats: {
    totalPoints: number;
    totalQuizzes: number;
    avgScore: number;
    streak: number;
  };
  achievements: Array<{ id: string; name: string; description: string; icon: string; points: number; earnedAt: string }>;
}

export interface AuthResponse {
  success: boolean;
  data: {
    user: User;
    accessToken: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private userSignal = signal<User | null>(null);
  private tokenSignal = signal<string | null>(null);

  readonly currentUser = this.userSignal;
  readonly accessToken = this.tokenSignal;
  readonly isLoggedIn = computed(() => !!this.userSignal() && !!this.tokenSignal());
  readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');

  loadCurrentUser(): Observable<User | null> {
    const token = this.getAccessToken();
    if (!token) return of(null);
    return this.http.get<{ data: { user: User } }>(`${environment.apiUrl}/auth/me`).pipe(
      tap((res) => this.userSignal.set(res.data.user)),
      map((res) => res.data.user),
      catchError(() => {
        this.clear();
        return of(null);
      })
    );
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, { email, password }).pipe(
      tap((res) => {
        this.userSignal.set(res.data.user);
        this.tokenSignal.set(res.data.accessToken);
        localStorage.setItem('qm_token', res.data.accessToken);
      })
    );
  }

  register(username: string, email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/register`, { username, email, password }).pipe(
      tap((res) => {
        this.userSignal.set(res.data.user);
        this.tokenSignal.set(res.data.accessToken);
        localStorage.setItem('qm_token', res.data.accessToken);
      })
    );
  }

  logout(): Observable<{ success: boolean; data: { message: string } }> {
    this.clear();
    return this.http.post<{ success: boolean; data: { message: string } }>(
      `${environment.apiUrl}/auth/logout`,
      {}
    );
  }

  refresh(): Observable<{ success: boolean; data: { accessToken: string } }> {
    return this.http.post<{ success: boolean; data: { accessToken: string } }>(
      `${environment.apiUrl}/auth/refresh-token`,
      {},
      { withCredentials: true }
    );
  }

  setAccessToken(token: string): void {
    this.tokenSignal.set(token);
    localStorage.setItem('qm_token', token);
  }

  getAccessToken(): string | null {
    return this.tokenSignal() ?? localStorage.getItem('qm_token');
  }

  getCurrentUser(): User | null {
    return this.userSignal();
  }

  refreshCurrentUser(): Observable<User | null> {
    return this.loadCurrentUser();
  }

  clear(): void {
    this.userSignal.set(null);
    this.tokenSignal.set(null);
    localStorage.removeItem('qm_token');
    this.router.navigate(['/login']);
  }
}
