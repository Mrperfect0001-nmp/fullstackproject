import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center px-4 py-12">
      <div class="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-8">
        <h1 class="text-2xl font-semibold mb-4">Create Account</h1>
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <label class="block">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">Username</span>
            <input
              type="text"
              name="username"
              autocomplete="username"
              formControlName="username"
              class="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label class="block">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">Email</span>
            <input
              type="email"
              name="email"
              autocomplete="email"
              formControlName="email"
              class="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            />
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
            {{ loading() ? 'Creating...' : 'Create account' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  form = new FormGroup({
    username: new FormControl('', [Validators.required, Validators.minLength(3)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(8)]),
  });

  loading = signal(false);

  constructor(
    private auth: AuthService,
    private router: Router,
    private toast: ToastService
  ) {}

  private storeEmailHistory(email: string): void {
    if (!email) return;
    const raw = localStorage.getItem('qm_registered_emails');
    let emails: string[] = [];
    try {
      emails = raw ? JSON.parse(raw) as string[] : [];
    } catch {
      emails = [];
    }
    const normalizedEmail = email.toLowerCase();
    if (!emails.includes(normalizedEmail)) {
      emails.push(normalizedEmail);
      localStorage.setItem('qm_registered_emails', JSON.stringify(emails));
    }
  }

  submit(): void {
    if (this.form.invalid) return;

    this.loading.set(true);

    const { username, email, password } = this.form.value;
    const usernameStr = String(username ?? '');
    const emailStr = String(email ?? '');
    const passwordStr = String(password ?? '');

    this.auth.register(usernameStr, emailStr, passwordStr).subscribe({
      next: (res) => {
        this.storeEmailHistory(emailStr);
        this.auth.setAccessToken(res.data.accessToken);
        this.toast.show('Account created successfully! You are now logged in.', 'success');
        this.router.navigate(['/']);
      },
      error: (err) => {
        console.error('Registration error:', err);
        const errorMessage = err?.error?.error ?? err?.error?.message ?? 'Registration failed';
        this.toast.show(errorMessage, 'error');
        this.loading.set(false);
      },
      complete: () => {
        this.loading.set(false);
      }
    });
  }
}
