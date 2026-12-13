import { Calendar, CheckCircle2, Circle, Edit3, Trash2 } from 'lucide-react';
import { CategoryBadge, PriorityBadge, StatusBadge } from '@/components/ui/Badges';
import { cn, formatRelativeDue, isTaskOverdue } from '@/lib/utils';
import type { Task } from '@/types';

interface TaskCardProps {
  task: Task;
  compact?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent, taskId: string) => void;
  onSelect: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
}

export function TaskCard({
  task,
  compact = false,
  draggable = false,
  onDragStart,
  onSelect,
  onEdit,
  onDelete,
  onToggleComplete,
}: TaskCardProps) {
  const isCompleted = task.status === 'COMPLETED';
  const overdue = isTaskOverdue(task);

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart ? (e) => onDragStart(e, task.id) : undefined}
      onClick={() => onSelect(task)}
      className={cn(
        'group relative cursor-pointer rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 hover:shadow-card dark:border-slate-800/90 dark:bg-navy-850 dark:hover:border-blue-500/40',
        draggable && 'cursor-grab active:cursor-grabbing',
        isCompleted && 'opacity-75',
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleComplete(task);
          }}
          aria-label={isCompleted ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
          className="mt-0.5 shrink-0 text-slate-400 transition hover:text-emerald-500"
        >
          {isCompleted ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          ) : (
            <Circle className="h-5 w-5" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={cn(
                'text-sm font-semibold text-slate-900 dark:text-white',
                isCompleted && 'line-through text-slate-500 dark:text-slate-400',
              )}
            >
              {task.title}
            </h3>

            <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(task);
                }}
                aria-label={`Edit ${task.title}`}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-500 dark:hover:bg-slate-800"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(task);
                }}
                aria-label={`Delete ${task.title}`}
                className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {!compact && task.description && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
              {task.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <PriorityBadge priority={task.priority} />
            {!compact && <StatusBadge status={task.status} />}
            <CategoryBadge name={task.category} color={task.categoryColor} />
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div
              className={cn(
                'inline-flex items-center gap-1',
                overdue && 'font-medium text-rose-500',
              )}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>{formatRelativeDue(task.dueDate)}</span>
            </div>

            {task.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {task.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    #{tag}
                  </span>
                ))}
                {task.tags.length > 2 && (
                  <span className="text-[11px] text-slate-400">
                    +{task.tags.length - 2}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

