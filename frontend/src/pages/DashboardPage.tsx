import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  ListTodo,
  Plus,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { useDashboardProductivity, useDashboardStats } from '@/hooks/useDashboard';
import { useTaskMutations } from '@/hooks/useTasks';
import { CategoryBadge, PriorityBadge } from '@/components/ui/Badges';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CardSkeleton, EmptyState, ErrorState } from '@/components/ui/States';
import { TaskDetailModal } from '@/components/tasks/TaskDetailModal';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { cn, formatRelativeDue, isTaskOverdue } from '@/lib/utils';
import type { Task } from '@/types';

export function DashboardPage() {
  const { user } = useAuth();
  const statsQuery = useDashboardStats();
  const productivityQuery = useDashboardProductivity();
  const { updateStatus, deleteTask } = useTaskMutations();

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const stats = statsQuery.data;
  const weekly = productivityQuery.data?.weeklyProductivity ?? [];

  const handleToggleComplete = (task: Task) => {
    const nextStatus = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
    updateStatus.mutate({ id: task.id, status: nextStatus });
    if (selectedTask?.id === task.id) {
      setSelectedTask({ ...task, status: nextStatus });
    }
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  if (statsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-24 animate-pulse rounded-2xl bg-white dark:bg-navy-850" />
        <CardSkeleton count={6} />
      </div>
    );
  }

  if (statsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load dashboard"
        message="We couldn't fetch your workspace statistics."
        onRetry={() => void statsQuery.refetch()}
      />
    );
  }

  const statCards = [
    {
      label: 'Total Tasks',
      value: stats?.totalTasks ?? 0,
      icon: ListTodo,
      accent: 'text-blue-500 bg-blue-500/10',
    },
    {
      label: 'Completed',
      value: stats?.completedTasks ?? 0,
      icon: CheckCircle2,
      accent: 'text-emerald-500 bg-emerald-500/10',
    },
    {
      label: 'Pending',
      value: stats?.pendingTasks ?? 0,
      icon: Circle,
      accent: 'text-slate-400 bg-slate-500/10',
    },
    {
      label: 'In Progress',
      value: stats?.inProgressTasks ?? 0,
      icon: Clock,
      accent: 'text-violet-500 bg-violet-500/10',
    },
    {
      label: 'Overdue',
      value: stats?.overdueTasks ?? 0,
      icon: AlertTriangle,
      accent: 'text-rose-500 bg-rose-500/10',
    },
    {
      label: 'Completion Rate',
      value: `${stats?.completionPercentage ?? 0}%`,
      icon: TrendingUp,
      accent: 'text-cyan-500 bg-cyan-500/10',
      progress: stats?.completionPercentage ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-white via-white to-blue-50/60 p-6 shadow-sm dark:border-slate-800/80 dark:from-navy-850 dark:via-navy-850 dark:to-blue-950/30 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-500">
            {todayFormatted}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            You have {stats?.pendingTasks ?? 0} pending and {stats?.inProgressTasks ?? 0}{' '}
            in-progress tasks across your workspace.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/tasks"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            View All Tasks
          </Link>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-blue-500/30 dark:border-slate-800/80 dark:bg-navy-850"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-xl',
                    card.accent,
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                {card.value}
              </p>
              {card.progress !== undefined && (
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-500"
                    style={{ width: `${card.progress}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Weekly Productivity + Upcoming Deadlines */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Weekly Productivity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tasks created vs completed over the past 7 days
              </p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-500 hover:text-blue-400"
            >
              Full Analytics
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dashCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#3B82F6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#dashCompleted)"
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#dashCreated)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-violet-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Deadlines
              </h2>
            </div>
            <Link
              to="/calendar"
              className="text-xs font-medium text-blue-500 hover:text-blue-400"
            >
              Calendar
            </Link>
          </div>

          {!stats?.upcomingDeadlines.length ? (
            <EmptyState
              title="All clear ahead"
              description="No upcoming deadlines scheduled."
            />
          ) : (
            <div className="space-y-2.5">
              {stats.upcomingDeadlines.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedTask(task)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition hover:border-blue-500/40 dark:border-slate-800 dark:bg-navy-900/70"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatRelativeDue(task.dueDate)}
                    </p>
                  </div>
                  <PriorityBadge priority={task.priority} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Tasks */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Tasks
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your latest tasks with one-click completion
            </p>
          </div>
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-500 hover:text-blue-400"
          >
            Manage Tasks
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {!stats?.recentTasks.length ? (
          <EmptyState
            title="No tasks yet"
            description="Create your first task to start tracking progress and productivity."
            action={
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              >
                <Plus className="h-4 w-4" />
                Create Task
              </button>
            }
          />
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {stats.recentTasks.map((task) => {
              const done = task.status === 'COMPLETED';
              const overdue = isTaskOverdue(task);
              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTask(task)}
                  className="flex cursor-pointer flex-col justify-between gap-3 py-3.5 transition hover:bg-slate-50/70 dark:hover:bg-navy-900/40 sm:flex-row sm:items-center sm:px-2"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleComplete(task);
                      }}
                      aria-label={`Toggle ${task.title}`}
                      className="text-slate-400 hover:text-emerald-500"
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div>
                      <p
                        className={cn(
                          'text-sm font-medium text-slate-900 dark:text-white',
                          done && 'line-through text-slate-400',
                        )}
                      >
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <CategoryBadge name={task.category} color={task.categoryColor} />
                        <span
                          className={cn(
                            'text-xs',
                            overdue
                              ? 'font-medium text-rose-500'
                              : 'text-slate-500 dark:text-slate-400',
                          )}
                        >
                          {formatRelativeDue(task.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pl-8 sm:pl-0">
                    <PriorityBadge priority={task.priority} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TaskFormModal
        open={createOpen || Boolean(editingTask)}
        task={editingTask}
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
        description={`Are you sure you want to delete "${deletingTask?.title}"? This action cannot be undone.`}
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

