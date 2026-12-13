import { AlertCircle, ArrowUp, CheckCircle2, Circle, Clock, Flame } from 'lucide-react';
import { cn, PRIORITY_META, STATUS_META } from '@/lib/utils';
import type { Priority, TaskStatus } from '@/types';

export function PriorityBadge({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority];
  const Icon =
    priority === 'URGENT'
      ? Flame
      : priority === 'HIGH'
        ? AlertCircle
        : priority === 'MEDIUM'
          ? ArrowUp
          : Circle;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        meta.badgeClass,
      )}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  const meta = STATUS_META[status];
  const Icon =
    status === 'COMPLETED' ? CheckCircle2 : status === 'IN_PROGRESS' ? Clock : Circle;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        meta.badgeClass,
      )}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

export function CategoryBadge({
  name,
  color,
}: {
  name: string | null;
  color?: string | null;
}) {
  if (!name) return null;
  const dotColor = color || '#3B82F6';

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: dotColor }}
      />
      {name}
    </span>
  );
}

