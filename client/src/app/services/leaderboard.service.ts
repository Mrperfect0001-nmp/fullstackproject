import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../environments/environment';

export interface LeaderboardEntry {
  userId: string;
  username: string;
  avatar?: string;
  points: number;
}

@Injectable({ providedIn: 'root' })
export class LeaderboardService {
  private http = inject(HttpClient);

  getGlobal(): Observable<{ leaderboard: LeaderboardEntry[] }> {
    return this.http.get<{ leaderboard: LeaderboardEntry[] }>(`${environment.apiUrl}/leaderboard/global`);
  }

  getWeekly(): Observable<{ leaderboard: LeaderboardEntry[] }> {
    return this.http.get<{ leaderboard: LeaderboardEntry[] }>(`${environment.apiUrl}/leaderboard/weekly`);
  }

  getByCategory(slug: string): Observable<{ leaderboard: LeaderboardEntry[] }> {
    return this.http.get<{ leaderboard: LeaderboardEntry[] }>(
      `${environment.apiUrl}/leaderboard/category/${slug}`
    );
  }
}
