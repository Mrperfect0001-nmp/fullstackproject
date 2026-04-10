import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center px-4 py-12">
      <div class="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-8">
        <h1 class="text-2xl font-semibold mb-4">Login</h1>
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <label class="block">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">Email</span>
            <input
              type="email"
              name="email"
              autocomplete="email"
              list="email-history"
              formControlName="email"
              class="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <datalist id="email-history">
              <option *ngFor="let email of recentEmails()" [value]="email"></option>
            </datalist>
          </label>

          <label class="block">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">Password</span>
            <input
              type="password"
              formControlName="password"
              class="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <button
            type="submit"
            class="w-full bg-primary text-white rounded-xl px-4 py-2 font-medium hover:opacity-90"
            [disabled]="form.invalid || loading()"
          >
            {{ loading() ? 'Signing in…' : 'Sign in' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent {
  form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
  });

  loading = signal(false);
  recentEmails = signal<string[]>([]);

  constructor(
    private auth: AuthService,
    private router: Router,
    private toast: ToastService
  ) {
    this.loadEmailHistory();
  }

  loadEmailHistory(): void {
    const raw = localStorage.getItem('qm_registered_emails');
    if (!raw) return;
    try {
      const emails = JSON.parse(raw) as string[];
      this.recentEmails.set(Array.isArray(emails) ? emails : []);
      if (emails.length) {
        this.form.patchValue({ email: emails[emails.length - 1] });
      }
    } catch {
      this.recentEmails.set([]);
    }
  }

  submit(): void {
    if (this.form.invalid) return;

    const { email, password } = this.form.value;
    const emailStr = String(email ?? '');

    if (!emailStr.includes('@')) {
      this.toast.show('Login via email only works. Please enter a valid email address.', 'error');
      return;
    }

    this.loading.set(true);
    const passwordStr = String(password ?? '');

    this.auth.login(emailStr, passwordStr).subscribe({
      next: (res) => {
        this.auth.setAccessToken(res.data.accessToken);
        this.toast.show('Logged in successfully', 'success');
        this.router.navigate(['/']);
      },
      error: (err) => {
        console.error('Login error:', err);
        const errorMessage = err?.error?.error ?? err?.error?.message ?? 'Login failed';
        this.toast.show(errorMessage, 'error');
        this.loading.set(false);
      },
      complete: () => {
        this.loading.set(false);
      }
    });
  }
}
