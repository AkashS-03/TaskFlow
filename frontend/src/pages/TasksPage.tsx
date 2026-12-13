import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  Circle,
  Columns3,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCategories } from '@/hooks/useCategories';
import { useTaskMutations, useTasks } from '@/hooks/useTasks';
import { CategoryBadge, PriorityBadge, StatusBadge } from '@/components/ui/Badges';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/States';
import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskDetailModal } from '@/components/tasks/TaskDetailModal';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { cn, formatRelativeDue, isTaskOverdue } from '@/lib/utils';
import type { Priority, Task, TaskStatus, TaskViewMode } from '@/types';

const VIEW_TABS: { id: TaskViewMode; label: string }[] = [
  { id: 'all', label: 'All Tasks' },
  { id: 'my-day', label: 'My Day' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'completed', label: 'Completed' },
];

const KANBAN_COLUMNS: { status: TaskStatus; title: string; accent: string }[] = [
  { status: 'TODO', title: 'To Do', accent: 'border-t-slate-500' },
  { status: 'IN_PROGRESS', title: 'In Progress', accent: 'border-t-violet-500' },
  { status: 'COMPLETED', title: 'Completed', accent: 'border-t-emerald-500' },
];

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialView = (searchParams.get('view') as TaskViewMode) || 'all';
  const initialCategory = searchParams.get('category') || '';

  const [view, setView] = useState<TaskViewMode>(initialView);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [sortBy, setSortBy] = useState<'createdAt' | 'dueDate' | 'priority'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [layout, setLayout] = useState<'list' | 'grid' | 'kanban'>('list');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<TaskStatus>('TODO');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  useEffect(() => {
    const paramView = (searchParams.get('view') as TaskViewMode) || 'all';
    const paramCategory = searchParams.get('category') || '';
    setView(paramView);
    setCategoryFilter(paramCategory);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: categories = [] } = useCategories();
  const tasksQuery = useTasks({
    view,
    search: debouncedSearch || undefined,
    status: statusFilter || undefined,
    priority: priorityFilter || undefined,
    category: categoryFilter || undefined,
    sortBy,
    sortOrder,
    page: layout === 'kanban' ? 1 : page,
    limit: layout === 'kanban' ? 100 : 12,
  });

  const { updateStatus, deleteTask } = useTaskMutations();
  const tasks = tasksQuery.data?.tasks ?? [];
  const pagination = tasksQuery.data?.pagination;

  const groupedKanban = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      TODO: [],
      IN_PROGRESS: [],
      COMPLETED: [],
    };
    for (const t of tasks) {
      map[t.status].push(t);
    }
    return map;
  }, [tasks]);

  const handleViewChange = (nextView: TaskViewMode) => {
    setView(nextView);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (nextView === 'all') next.delete('view');
    else next.set('view', nextView);
    setSearchParams(next);
  };

  const handleToggleComplete = (task: Task) => {
    const nextStatus: TaskStatus = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
    updateStatus.mutate({ id: task.id, status: nextStatus });
    if (selectedTask?.id === task.id) {
      setSelectedTask({ ...task, status: nextStatus });
    }
  };

  const handleDropColumn = (targetStatus: TaskStatus) => {
    if (!draggedTaskId) return;
    const target = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!target || target.status === targetStatus) return;
    updateStatus.mutate({ id: target.id, status: targetStatus });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Tasks
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organize, filter, sort, and track tasks across list, grid, and Kanban views.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateDefaultStatus('TODO');
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          Create Task
        </button>
      </div>

      {/* Organization Tabs + Layout Switcher */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-navy-850">
          {VIEW_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleViewChange(tab.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                view === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-navy-850">
          {[
            { id: 'list' as const, icon: List, label: 'List view' },
            { id: 'grid' as const, icon: LayoutGrid, label: 'Card view' },
            { id: 'kanban' as const, icon: Columns3, label: 'Kanban view' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayout(item.id)}
                aria-label={item.label}
                title={item.label}
                className={cn(
                  'rounded-lg p-2 transition',
                  layout === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800',
                )}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/80 dark:bg-navy-850 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks, tags, categories..."
            aria-label="Search tasks"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as TaskStatus | '');
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Statuses</option>
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
        </select>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value as Priority | '');
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>

        <div className="flex gap-1.5">
          <select
            aria-label="Sort tasks by"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'createdAt' | 'dueDate' | 'priority')
            }
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
          >
            <option value="createdAt">Created</option>
            <option value="dueDate">Due Date</option>
            <option value="priority">Priority</option>
          </select>
          <button
            type="button"
            onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
            aria-label={`Sort order: ${sortOrder}`}
            title={`Sort ${sortOrder === 'asc' ? 'ascending' : 'descending'}`}
            className="rounded-xl border border-slate-200 px-2.5 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {tasksQuery.isLoading ? (
        <ListSkeleton rows={5} />
      ) : tasksQuery.isError ? (
        <ErrorState
          title="Unable to load tasks"
          onRetry={() => void tasksQuery.refetch()}
        />
      ) : tasks.length === 0 && layout !== 'kanban' ? (
        <EmptyState
          title="No matching tasks"
          description="Try adjusting your filters or create a new task to get started."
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
      ) : layout === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onSelect={setSelectedTask}
              onEdit={setEditingTask}
              onDelete={setDeletingTask}
              onToggleComplete={handleToggleComplete}
            />
          ))}
        </div>
      ) : layout === 'kanban' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {KANBAN_COLUMNS.map((col) => {
            const colTasks = groupedKanban[col.status];
            return (
              <div
                key={col.status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropColumn(col.status)}
                className={cn(
                  'flex min-h-[420px] flex-col rounded-2xl border border-slate-200 border-t-4 bg-slate-100/60 p-4 dark:border-slate-800 dark:bg-navy-900/70',
                  col.accent,
                )}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {col.title}
                    </h3>
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCreateDefaultStatus(col.status);
                      setCreateOpen(true);
                    }}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    aria-label={`Add task to ${col.title}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-3">
                  {colTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      compact
                      draggable
                      onDragStart={(_, id) => setDraggedTaskId(id)}
                      onSelect={setSelectedTask}
                      onEdit={setEditingTask}
                      onDelete={setDeletingTask}
                      onToggleComplete={handleToggleComplete}
                    />
                  ))}
                  {colTasks.length === 0 && (
                    <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-400 dark:border-slate-800">
                      Drop tasks here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-navy-850">
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {tasks.map((task) => {
              const completed = task.status === 'COMPLETED';
              const overdue = isTaskOverdue(task);
              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTask(task)}
                  className="flex cursor-pointer flex-col justify-between gap-3 p-4 transition hover:bg-slate-50 dark:hover:bg-navy-900/50 md:flex-row md:items-center"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleComplete(task);
                      }}
                      aria-label={
                        completed
                          ? `Reopen ${task.title}`
                          : `Complete ${task.title}`
                      }
                      className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-500"
                    >
                      {completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <p
                        className={cn(
                          'text-sm font-semibold text-slate-900 dark:text-white',
                          completed && 'line-through text-slate-400',
                        )}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <StatusBadge status={task.status} />
                        <PriorityBadge priority={task.priority} />
                        <CategoryBadge name={task.category} color={task.categoryColor} />
                        {task.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 pl-8 md:justify-end md:pl-0">
                    <div
                      className={cn(
                        'inline-flex items-center gap-1.5 text-xs',
                        overdue
                          ? 'font-medium text-rose-500'
                          : 'text-slate-500 dark:text-slate-400',
                      )}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{formatRelativeDue(task.dueDate)}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingTask(task);
                        }}
                        aria-label={`Edit ${task.title}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-500 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingTask(task);
                        }}
                        aria-label={`Delete ${task.title}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pagination */}
      {layout !== 'kanban' && pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} tasks)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40 dark:border-slate-800"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40 dark:border-slate-800"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <TaskFormModal
        open={createOpen || Boolean(editingTask)}
        task={editingTask}
        defaultStatus={createDefaultStatus}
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

