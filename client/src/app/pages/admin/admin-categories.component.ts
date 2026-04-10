import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService, Category } from '../../services/admin.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="max-w-7xl mx-auto px-4 py-10">
      <div class="flex items-center justify-between mb-8">
        <div class="flex items-center gap-3">
          <button
            (click)="goBack()"
            class="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            ← Back
          </button>
          <div>
            <h1 class="text-3xl font-semibold mb-2">Manage Categories</h1>
            <p class="text-gray-600 dark:text-gray-400">Create and organize categories</p>
          </div>
        </div>
        <button
          (click)="openCreateModal()"
          class="bg-primary text-white rounded-xl px-6 py-2 font-medium hover:opacity-90"
        >
          + New Category
        </button>
      </div>

      <!-- Modal for Create/Edit -->
      <div *ngIf="showModal()" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div class="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-md w-full">
          <h2 class="text-2xl font-semibold mb-4">{{ editingId() ? 'Edit' : 'Create' }} Category</h2>

          <div class="space-y-4 mb-6">
            <div>
              <label class="block text-sm font-medium mb-1">Name</label>
              <input
                type="text"
                [(ngModel)]="formData.name"
                class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2"
              />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Slug</label>
              <input
                type="text"
                [(ngModel)]="formData.slug"
                class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2"
              />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Icon</label>
              <input
                type="text"
                [(ngModel)]="formData.icon"
                placeholder="e.g., 🧠"
                class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2"
              />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Color</label>
              <input
                type="color"
                [(ngModel)]="formData.color"
                class="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-2 h-10"
              />
            </div>
            <div>
              <label class="flex items-center gap-2">
                <input type="checkbox" [ngModel]="formData.isActive" (ngModelChange)="formData.isActive = $event" />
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
              (click)="saveCategory()"
              class="px-4 py-2 rounded-xl bg-primary text-white hover:opacity-90"
            >
              {{ editingId() ? 'Update' : 'Create' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Categories Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
          *ngFor="let category of categories()"
          class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm hover:shadow-lg transition"
        >
          <div class="flex items-center justify-between mb-4">
            <div class="text-4xl">{{ category.icon }}</div>
            <div class="flex gap-2">
              <button (click)="editCategory(category)" class="text-primary hover:text-primary/70 text-sm">
                Edit
              </button>
              <button (click)="deleteCategory(category._id)" class="text-red-600 hover:text-red-800 text-sm">
                Delete
              </button>
            </div>
          </div>

          <h3 class="text-lg font-semibold mb-1">{{ category.name }}</h3>
          <p class="text-xs text-gray-500 mb-3">{{ category.slug }}</p>
          <div class="flex justify-between items-center text-sm">
            <span class="text-gray-600 dark:text-gray-400">{{ category.quizCount }} quizzes</span>
            <span
              *ngIf="category.isActive"
              class="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 px-2 py-1 rounded text-xs"
            >
              Active
            </span>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdminCategoriesComponent implements OnInit {
  categories = signal<Category[]>([]);
  showModal = signal(false);
  editingId = signal<string | null>(null);
  formData: Partial<Category> = {};

  constructor(private adminService: AdminService, private toast: ToastService, private router: Router) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.adminService.getCategories().subscribe({
      next: (res) => {
        this.categories.set(res.data.categories || []);
      },
      error: () => {
        this.toast.show('Failed to load categories', 'error');
      },
    });
  }

  openCreateModal(): void {
    this.formData = { isActive: true };
    this.editingId.set(null);
    this.showModal.set(true);
  }

  editCategory(category: Category): void {
    this.formData = { ...category };
    this.editingId.set(category._id);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.formData = {};
    this.editingId.set(null);
  }

  saveCategory(): void {
    if (!this.formData.name || !this.formData.slug) {
      this.toast.show('Please fill in all required fields', 'error');
      return;
    }

    const id = this.editingId();
    if (id) {
      this.adminService.updateCategory(id, this.formData).subscribe({
        next: (res: any) => {
          this.toast.show('Category updated successfully', 'success');
          this.loadCategories();
          this.closeModal();
        },
        error: () => {
          this.toast.show('Failed to update category', 'error');
        },
      });
    } else {
      this.adminService.createCategory(this.formData).subscribe({
        next: () => {
          this.toast.show('Category created successfully', 'success');
          this.loadCategories();
          this.closeModal();
        },
        error: () => {
          this.toast.show('Failed to create category', 'error');
        },
      });
    }
  }

  deleteCategory(id: string): void {
    if (!confirm('Are you sure you want to delete this category?')) return;

    this.adminService.deleteCategory(id).subscribe({
      next: () => {
        this.toast.show('Category deleted successfully', 'success');
        this.loadCategories();
      },
      error: () => {
        this.toast.show('Failed to delete category', 'error');
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/admin']);
  }
}
