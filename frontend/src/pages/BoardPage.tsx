import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useCategories } from '@/hooks/useCategories';
import { useTaskMutations, useTasks } from '@/hooks/useTasks';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState, ListSkeleton } from '@/components/ui/States';
import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskDetailModal } from '@/components/tasks/TaskDetailModal';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { cn } from '@/lib/utils';
import type { Priority, Task, TaskStatus } from '@/types';

const COLUMNS: { status: TaskStatus; title: string; subtitle: string; accent: string }[] = [
  {
    status: 'TODO',
    title: 'To Do',
    subtitle: 'Planned & queued',
    accent: 'border-t-slate-500',
  },
  {
    status: 'IN_PROGRESS',
    title: 'In Progress',
    subtitle: 'Active focus',
    accent: 'border-t-violet-500',
  },
  {
    status: 'COMPLETED',
    title: 'Completed',
    subtitle: 'Shipped & done',
    accent: 'border-t-emerald-500',
  },
];

export function BoardPage() {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('TODO');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const { data: categories = [] } = useCategories();
  const tasksQuery = useTasks({
    search: search || undefined,
    priority: priorityFilter || undefined,
    category: categoryFilter || undefined,
    limit: 200,
  });
  const { updateStatus, deleteTask } = useTaskMutations();

  const tasks = tasksQuery.data?.tasks ?? [];

  const columns = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      TODO: [],
      IN_PROGRESS: [],
      COMPLETED: [],
    };
    for (const task of tasks) {
      grouped[task.status].push(task);
    }
    return grouped;
  }, [tasks]);

  const handleDrop = (targetStatus: TaskStatus) => {
    setDragOverColumn(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task || task.status === targetStatus) return;
    updateStatus.mutate({ id: task.id, status: targetStatus });
  };

  const handleToggleComplete = (task: Task) => {
    const nextStatus: TaskStatus = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
    updateStatus.mutate({ id: task.id, status: nextStatus });
    if (selectedTask?.id === task.id) {
      setSelectedTask({ ...task, status: nextStatus });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kanban Board
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Drag and drop tasks across stages to update workflow status in real time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDefaultStatus('TODO');
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/80 dark:bg-navy-850 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter board tasks..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
          />
        </div>

        <select
          aria-label="Filter board by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as Priority | '')}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        <select
          aria-label="Filter board by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {tasksQuery.isLoading ? (
        <ListSkeleton rows={4} />
      ) : tasksQuery.isError ? (
        <ErrorState
          title="Unable to load Kanban board"
          onRetry={() => void tasksQuery.refetch()}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const colTasks = columns[col.status];
            const isOver = dragOverColumn === col.status;
            return (
              <div
                key={col.status}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverColumn(col.status);
                }}
                onDragLeave={() => setDragOverColumn(null)}
                onDrop={() => handleDrop(col.status)}
                className={cn(
                  'flex min-h-[520px] flex-col rounded-2xl border border-slate-200 border-t-4 bg-slate-100/70 p-4 transition-colors dark:border-slate-800 dark:bg-navy-900/75',
                  col.accent,
                  isOver && 'border-blue-500 bg-blue-500/5 dark:bg-blue-500/10',
                )}
              >
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        {col.title}
                      </h2>
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {colTasks.length}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {col.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDefaultStatus(col.status);
                      setCreateOpen(true);
                    }}
                    aria-label={`Add task to ${col.title}`}
                    className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-blue-500 hover:text-blue-500 dark:border-slate-700 dark:bg-navy-850 dark:text-slate-300"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-3">
                  {colTasks.map((task) => (
                    <div key={task.id} className="space-y-1">
                      <TaskCard
                        task={task}
                        compact
                        draggable
                        onDragStart={(_, id) => setDraggedTaskId(id)}
                        onSelect={setSelectedTask}
                        onEdit={setEditingTask}
                        onDelete={setDeletingTask}
                        onToggleComplete={handleToggleComplete}
                      />
                    </div>
                  ))}

                  {colTasks.length === 0 && (
                    <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-400 dark:border-slate-800">
                      Drag tasks here or click + to add
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskFormModal
        open={createOpen || Boolean(editingTask)}
        task={editingTask}
        defaultStatus={defaultStatus}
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

