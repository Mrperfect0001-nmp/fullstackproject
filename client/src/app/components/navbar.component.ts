import { CommonModule, Location } from '@angular/common';
import { Component, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ThemeService } from '../services/theme.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="w-full bg-white/70 dark:bg-gray-900/70 backdrop-blur border-b border-gray-100 dark:border-gray-800">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <button
          type="button"
          class="mr-3 text-sm text-primary hover:underline"
          (click)="goBack()"
        >
          ← Back
        </button>
        <a routerLink="/" class="font-bold text-lg text-primary">QuizMaster Pro</a>

        <div class="hidden md:flex items-center gap-3">
          <a routerLink="/quizzes" routerLinkActive="text-primary" class="text-sm hover:text-primary">Quizzes</a>
          <a routerLink="/leaderboard" routerLinkActive="text-primary" class="text-sm hover:text-primary">Leaderboard</a>
          <a routerLink="/profile" routerLinkActive="text-primary" class="text-sm hover:text-primary" *ngIf="isLoggedIn()">Profile</a>
          <a routerLink="/admin" routerLinkActive="text-primary" class="text-sm hover:text-primary font-medium" *ngIf="isAdmin()">Admin</a>
          <button
            type="button"
            class="px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm"
            (click)="theme.toggle()"
          >
            {{ theme.current() === 'dark' ? 'Light' : 'Dark' }}
          </button>
          <button
            *ngIf="isLoggedIn()"
            type="button"
            class="px-4 py-2 rounded-xl bg-primary text-white text-sm"
            (click)="logout()"
          >
            Logout
          </button>
          <a
            *ngIf="!isLoggedIn()"
            routerLink="/register"
            class="px-4 py-2 rounded-xl border border-primary text-primary text-sm hover:bg-primary/10"
            >Register</a
          >
          <a
            *ngIf="!isLoggedIn()"
            routerLink="/login"
            class="px-4 py-2 rounded-xl bg-primary text-white text-sm"
            >Login</a
          >
        </div>

        <div class="md:hidden">
          <button type="button" class="px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800" (click)="toggleMenu()">
            {{ menuOpen ? 'Close' : 'Menu' }}
          </button>
        </div>
      </div>

      <div *ngIf="menuOpen" class="md:hidden bg-white/90 dark:bg-gray-900/90 border-t border-gray-100 dark:border-gray-800">
        <div class="flex flex-col gap-2 px-4 py-4">
          <a routerLink="/quizzes" class="text-sm" (click)="toggleMenu()">Quizzes</a>
          <a routerLink="/leaderboard" class="text-sm" (click)="toggleMenu()">Leaderboard</a>
          <a routerLink="/profile" class="text-sm" *ngIf="isLoggedIn()" (click)="toggleMenu()">Profile</a>
          <a routerLink="/admin" class="text-sm font-medium" *ngIf="isAdmin()" (click)="toggleMenu()">Admin</a>
          <button type="button" class="text-sm" (click)="theme.toggle()">Toggle Theme</button>
          <button
            *ngIf="isLoggedIn()"
            type="button"
            class="text-sm"
            (click)="logout(); toggleMenu();"
          >
            Logout
          </button>
          <a *ngIf="!isLoggedIn()" routerLink="/register" class="text-sm" (click)="toggleMenu()">Register</a>
          <a *ngIf="!isLoggedIn()" routerLink="/login" class="text-sm" (click)="toggleMenu()">Login</a>
        </div>
      </div>
    </nav>
  `,
})
export class NavbarComponent {
  menuOpen = false;
  auth = this.authService;
  isLoggedIn = computed(() => this.auth.isLoggedIn());
  isAdmin = computed(() => this.auth.isAdmin());
  theme = this.themeService;

  constructor(private authService: AuthService, private themeService: ThemeService, private location: Location) {}

  goBack(): void {
    this.location.back();
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  logout(): void {
    if (confirm('Are you sure you want to logout?')) {
      this.authService.logout().subscribe({
        next: () => {
          // Already navigated by auth service
        },
        error: (err) => {
          console.error('Logout error:', err);
          // Even if logout fails, the auth service clears the token
        }
      });
    }
  }
}
