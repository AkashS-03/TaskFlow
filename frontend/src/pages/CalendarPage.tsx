import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Plus,
} from 'lucide-react';
import { useTaskMutations, useTasks } from '@/hooks/useTasks';
import { PriorityBadge } from '@/components/ui/Badges';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { TaskDetailModal } from '@/components/tasks/TaskDetailModal';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { cn, PRIORITY_META, toDateInputValue } from '@/lib/utils';
import type { Task, TaskStatus } from '@/types';

function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function CalendarPage() {
  const [mode, setMode] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState(() => dateKey(new Date()));

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const tasksQuery = useTasks({ limit: 200 });
  const { updateStatus, deleteTask } = useTaskMutations();
  const tasks = tasksQuery.data?.tasks ?? [];

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const key = toDateInputValue(task.dueDate);
      if (!key) continue;
      const existing = map.get(key) ?? [];
      existing.push(task);
      map.set(key, existing);
    }
    return map;
  }, [tasks]);

  const calendarDays = useMemo(() => {
    const days: Date[] = [];
    if (mode === 'month') {
      const year = cursorDate.getFullYear();
      const month = cursorDate.getMonth();
      const firstOfMonth = new Date(year, month, 1);
      const startOffset = firstOfMonth.getDay();
      const gridStart = new Date(year, month, 1 - startOffset);
      for (let i = 0; i < 42; i++) {
        const d = new Date(gridStart);
        d.setDate(gridStart.getDate() + i);
        days.push(d);
      }
    } else {
      const dayOfWeek = cursorDate.getDay();
      const weekStart = new Date(cursorDate);
      weekStart.setDate(cursorDate.getDate() - dayOfWeek);
      for (let i = 0; i < 7; i++) {
        const d = new Date(weekStart);
        d.setDate(weekStart.getDate() + i);
        days.push(d);
      }
    }
    return days;
  }, [cursorDate, mode]);

  const handleNavigate = (dir: -1 | 1) => {
    const next = new Date(cursorDate);
    if (mode === 'month') {
      next.setMonth(next.getMonth() + dir);
    } else {
      next.setDate(next.getDate() + dir * 7);
    }
    setCursorDate(next);
  };

  const todayKey = dateKey(new Date());
  const selectedDayTasks = tasksByDate.get(selectedDateKey) ?? [];
  const selectedDateLabel = new Date(`${selectedDateKey}T12:00:00`).toLocaleDateString(
    'en-US',
    { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
  );

  const headerTitle =
    mode === 'month'
      ? cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : `Week of ${calendarDays[0].toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })} – ${calendarDays[6].toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}`;

  const handleToggleComplete = (task: Task) => {
    const nextStatus: TaskStatus = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
    updateStatus.mutate({ id: task.id, status: nextStatus });
    if (selectedTask?.id === task.id) {
      setSelectedTask({ ...task, status: nextStatus });
    }
  };

  if (tasksQuery.isError) {
    return (
      <ErrorState
        title="Unable to load calendar"
        onRetry={() => void tasksQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Calendar
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Visualize task deadlines across monthly and weekly schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-navy-850">
            <button
              type="button"
              onClick={() => setMode('month')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                mode === 'month'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400',
              )}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setMode('week')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                mode === 'week'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400',
              )}
            >
              Week
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-glow"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Calendar Grid */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-navy-850 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {headerTitle}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCursorDate(now);
                  setSelectedDateKey(dateKey(now));
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => handleNavigate(-1)}
                aria-label="Previous period"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNavigate(1)}
                aria-label="Next period"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="py-2">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((day) => {
              const key = dateKey(day);
              const dayTasks = tasksByDate.get(key) ?? [];
              const isCurrentMonth = day.getMonth() === cursorDate.getMonth();
              const isSelected = key === selectedDateKey;
              const isToday = key === todayKey;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDateKey(key)}
                  className={cn(
                    'flex flex-col items-start rounded-xl border p-2 text-left transition',
                    mode === 'week' ? 'min-h-[180px]' : 'min-h-[92px]',
                    isSelected
                      ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/30'
                      : 'border-slate-200/80 hover:border-blue-500/40 dark:border-slate-800/80',
                    !isCurrentMonth && mode === 'month' && 'opacity-45',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                      isToday
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-700 dark:text-slate-200',
                    )}
                  >
                    {day.getDate()}
                  </span>

                  <div className="mt-1.5 w-full space-y-1 overflow-hidden">
                    {dayTasks.slice(0, mode === 'week' ? 6 : 2).map((t) => (
                      <div
                        key={t.id}
                        className={cn(
                          'flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-[11px] font-medium',
                          t.status === 'COMPLETED'
                            ? 'bg-emerald-500/10 text-emerald-600 line-through dark:text-emerald-400'
                            : 'bg-slate-100 text-slate-700 dark:bg-navy-900 dark:text-slate-200',
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 shrink-0 rounded-full',
                            PRIORITY_META[t.priority].dotClass,
                          )}
                        />
                        <span className="truncate">{t.title}</span>
                      </div>
                    ))}
                    {dayTasks.length > (mode === 'week' ? 6 : 2) && (
                      <span className="block px-1 text-[10px] font-medium text-blue-500">
                        +{dayTasks.length - (mode === 'week' ? 6 : 2)} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-500">
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>Selected Date</span>
              </div>
              <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                {selectedDateLabel}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="rounded-xl bg-blue-600/15 p-2 text-blue-500 transition hover:bg-blue-600/25"
              title="Add task on selected date"
              aria-label="Add task on selected date"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {selectedDayTasks.length === 0 ? (
              <EmptyState
                title="No tasks due"
                description="Nothing scheduled on this date yet."
                action={
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Schedule Task
                  </button>
                }
              />
            ) : (
              selectedDayTasks.map((task) => {
                const done = task.status === 'COMPLETED';
                return (
                  <div
                    key={task.id}
                    onClick={() => setSelectedTask(task)}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition hover:border-blue-500/40 dark:border-slate-800 dark:bg-navy-900/70"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleComplete(task);
                      }}
                      className="mt-0.5 text-slate-400 hover:text-emerald-500"
                      aria-label={`Toggle ${task.title}`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'text-sm font-medium text-slate-900 dark:text-white',
                          done && 'line-through text-slate-400',
                        )}
                      >
                        {task.title}
                      </p>
                      <div className="mt-1.5">
                        <PriorityBadge priority={task.priority} />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <TaskFormModal
        open={createOpen || Boolean(editingTask)}
        task={editingTask}
        defaultDueDate={selectedDateKey}
        onClose={() => {
          setCreateOpen(false);
          setEditingTask(null);
        }}
      />

      <TaskDetailModal
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onEdit={(t) => {
          setSelectedTask(null);
          setEditingTask(t);
        }}
        onDelete={(t) => {
          setSelectedTask(null);
          setDeletingTask(t);
        }}
        onToggleComplete={handleToggleComplete}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Delete task"
        description={`Are you sure you want to delete "${deletingTask?.title}"?`}
        isLoading={deleteTask.isPending}
        onCancel={() => setDeletingTask(null)}
        onConfirm={async () => {
          if (!deletingTask) return;
          await deleteTask.mutateAsync(deletingTask.id);
          setDeletingTask(null);
        }}
      />
    </div>
  );
}

