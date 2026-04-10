import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home.component';
import { LoginComponent } from './pages/login.component';
import { RegisterComponent } from './pages/register.component';
import { QuizzesComponent } from './pages/quizzes.component';
import { QuizDetailComponent } from './pages/quiz-detail.component';
import { QuizPlayComponent } from './pages/quiz-play.component';
import { ResultsComponent } from './pages/results.component';
import { LeaderboardComponent } from './pages/leaderboard.component';
import { ProfileComponent } from './pages/profile.component';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';
import { AdminDashboardComponent } from './pages/admin/admin-dashboard.component';
import { AdminQuizzesComponent } from './pages/admin/admin-quizzes.component';
import { AdminUsersComponent } from './pages/admin/admin-users.component';
import { AdminCategoriesComponent } from './pages/admin/admin-categories.component';
import { QuizGeneratorComponent } from './pages/admin/quiz-generator.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'quizzes', component: QuizzesComponent },
  { path: 'quizzes/category/:category', component: QuizzesComponent },
  { path: 'quizzes/:slug', component: QuizDetailComponent },
  { path: 'quizzes/:slug/play', component: QuizPlayComponent, canActivate: [authGuard] },
  { path: 'results/:scoreId', component: ResultsComponent, canActivate: [authGuard] },
  { path: 'leaderboard', component: LeaderboardComponent },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  
  // Admin routes
  { path: 'admin', component: AdminDashboardComponent, canActivate: [adminGuard] },
  { path: 'admin/quizzes', component: AdminQuizzesComponent, canActivate: [adminGuard] },
  { path: 'admin/users', component: AdminUsersComponent, canActivate: [adminGuard] },
  { path: 'admin/categories', component: AdminCategoriesComponent, canActivate: [adminGuard] },
  { path: 'admin/quiz-generator', component: QuizGeneratorComponent, canActivate: [adminGuard] },
  
  { path: '**', redirectTo: '' },
];

