import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Priority, Task, TaskStatus } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const PRIORITY_META: Record<
  Priority,
  { label: string; badgeClass: string; dotClass: string; hex: string }
> = {
  LOW: {
    label: 'Low',
    badgeClass:
      'bg-slate-500/10 text-slate-600 border-slate-500/20 dark:text-slate-300 dark:bg-slate-400/10',
    dotClass: 'bg-slate-400',
    hex: '#64748B',
  },
  MEDIUM: {
    label: 'Medium',
    badgeClass:
      'bg-blue-500/10 text-blue-600 border-blue-500/25 dark:text-blue-400 dark:bg-blue-500/15',
    dotClass: 'bg-blue-500',
    hex: '#3B82F6',
  },
  HIGH: {
    label: 'High',
    badgeClass:
      'bg-amber-500/10 text-amber-600 border-amber-500/25 dark:text-amber-400 dark:bg-amber-500/15',
    dotClass: 'bg-amber-500',
    hex: '#F59E0B',
  },
  URGENT: {
    label: 'Urgent',
    badgeClass:
      'bg-rose-500/10 text-rose-600 border-rose-500/25 dark:text-rose-400 dark:bg-rose-500/15',
    dotClass: 'bg-rose-500',
    hex: '#EF4444',
  },
};

export const STATUS_META: Record<
  TaskStatus,
  { label: string; badgeClass: string; accentClass: string }
> = {
  TODO: {
    label: 'To Do',
    badgeClass:
      'bg-slate-500/10 text-slate-600 border-slate-500/20 dark:text-slate-300 dark:bg-slate-500/15',
    accentClass: 'border-t-slate-500',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badgeClass:
      'bg-violet-500/10 text-violet-600 border-violet-500/25 dark:text-violet-400 dark:bg-violet-500/15',
    accentClass: 'border-t-violet-500',
  },
  COMPLETED: {
    label: 'Completed',
    badgeClass:
      'bg-emerald-500/10 text-emerald-600 border-emerald-500/25 dark:text-emerald-400 dark:bg-emerald-500/15',
    accentClass: 'border-t-emerald-500',
  },
};

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'No date';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDue(dateStr: string | null | undefined): string {
  if (!dateStr) return 'No due date';
  const date = new Date(dateStr);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (startTarget.getTime() - startToday.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays < -1) return `${Math.abs(diffDays)}d overdue`;
  if (diffDays <= 7) return `In ${diffDays}d`;
  return formatDate(dateStr);
}

export function isTaskOverdue(task: Pick<Task, 'dueDate' | 'status'>): boolean {
  if (!task.dueDate || task.status === 'COMPLETED') return false;
  return new Date(task.dueDate).getTime() < Date.now();
}

export function toDateInputValue(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toEndOfDayIso(dateInput: string): string | null {
  if (!dateInput) return null;
  const [y, m, d] = dateInput.split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d, 23, 59, 59, 999);
  return date.toISOString();
}

export function toStartOfDayIso(dateInput: string): string | null {
  if (!dateInput) return null;
  const [y, m, d] = dateInput.split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d, 0, 0, 0, 0);
  return date.toISOString();
}

