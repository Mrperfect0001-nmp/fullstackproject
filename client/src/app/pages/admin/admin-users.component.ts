import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService, User } from '../../services/admin.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="max-w-7xl mx-auto px-4 py-10">
      <div>
        <h1 class="text-3xl font-semibold mb-2">Manage Users</h1>
        <p class="text-gray-600 dark:text-gray-400">View and manage user accounts</p>
      </div>

      <!-- Users List -->
      <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm mt-8">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead>
              <tr class="border-b border-gray-200 dark:border-gray-700">
                <th class="text-left py-3 px-4 text-sm font-semibold">Username</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Email</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Role</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Quizzes</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Score</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Achievements</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Status</th>
                <th class="text-left py-3 px-4 text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let user of users()" class="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800">
                <td class="py-3 px-4 text-sm font-medium">
                  {{ user.username }}
                  <div *ngIf="user.achievements?.length" class="mt-2 flex flex-wrap gap-1">
                    <span *ngFor="let achievement of user.achievements.slice(0, 4)" class="text-xs px-2 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      {{ achievement.icon }}
                    </span>
                    <span *ngIf="user.achievements.length > 4" class="text-xs px-2 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500">
                      +{{ user.achievements.length - 4 }}
                    </span>
                  </div>
                </td>
                <td class="py-3 px-4 text-sm">{{ user.email }}</td>
                <td class="py-3 px-4 text-sm">
                  <span
                    [ngClass]="{
                      'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200': user.role === 'admin',
                      'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200': user.role === 'moderator',
                      'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200': user.role === 'user'
                    }"
                    class="px-2 py-1 rounded text-xs capitalize"
                  >
                    {{ user.role }}
                  </span>
                </td>
                <td class="py-3 px-4 text-sm">{{ user.stats.totalQuizzes }}</td>
                <td class="py-3 px-4 text-sm">{{ user.stats.avgScore | number : '1.1-1' }}%</td>
                <td class="py-3 px-4 text-sm">{{ user.achievements?.length || 0 }}</td>
                <td class="py-3 px-4 text-sm">
                  <span *ngIf="user.isActive" class="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 px-2 py-1 rounded text-xs">
                    Active
                  </span>
                  <span *ngIf="!user.isActive" class="bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200 px-2 py-1 rounded text-xs">
                    Inactive
                  </span>
                </td>
                <td class="py-3 px-4 text-sm">
                  <button
                    (click)="openEditModal(user)"
                    class="text-primary hover:underline"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Edit Modal -->
      <div *ngIf="showModal()" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div class="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-md w-full">
          <h2 class="text-2xl font-semibold mb-4">Edit User: {{ editingUser()?.username }}</h2>

          <div class="space-y-4 mb-6">
            <div>
              <label class="block text-sm font-medium mb-1">Role</label>
              <select
                [(ngModel)]="editForm.role"
                class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2"
              >
                <option value="user">User</option>
                <option value="moderator">Moderator</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label class="flex items-center gap-2">
                <input type="checkbox" [(ngModel)]="editForm.isActive" />
                <span class="text-sm">Active</span>
              </label>
            </div>
          </div>

          <div class="flex gap-3 justify-end">
            <button
              (click)="closeModal()"
              class="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              (click)="saveUser()"
              class="px-4 py-2 rounded-xl bg-primary text-white hover:opacity-90"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdminUsersComponent implements OnInit {
  users = signal<User[]>([]);
  showModal = signal(false);
  editingUser = signal<User | null>(null);
  editForm: Partial<User> = {};

  constructor(private adminService: AdminService, private toast: ToastService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.adminService.getUsers().subscribe({
      next: (res) => {
        this.users.set(res.data.users || []);
      },
      error: () => {
        this.toast.show('Failed to load users', 'error');
      },
    });
  }

  openEditModal(user: User): void {
    this.editingUser.set(user);
    this.editForm = { role: user.role, isActive: user.isActive };
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editingUser.set(null);
    this.editForm = {};
  }

  saveUser(): void {
    const user = this.editingUser();
    if (!user) return;

    this.adminService.updateUser(user._id, this.editForm).subscribe({
      next: (res: any) => {
        this.toast.show('User updated successfully', 'success');
        this.loadUsers();
        this.closeModal();
      },
      error: () => {
        this.toast.show('Failed to update user', 'error');
      },
    });
  }
}
