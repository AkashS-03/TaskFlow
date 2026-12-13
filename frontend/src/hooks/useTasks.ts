import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api';
import { taskService } from '@/services/task.service';
import type { TaskFilters, TaskPayload, TaskStatus } from '@/types';

export function useTasks(filters: TaskFilters = {}) {
  return useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => taskService.getTasks(filters),
  });
}

export function useTaskMutations() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const createTask = useMutation({
    mutationFn: (payload: TaskPayload) => taskService.createTask(payload),
    onSuccess: (task) => {
      invalidate();
      toast.success(`Task "${task.title}" created`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to create task'));
    },
  });

  const updateTask = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TaskPayload> }) =>
      taskService.updateTask(id, payload),
    onSuccess: (task) => {
      invalidate();
      if (task.status === 'COMPLETED') {
        toast.success(`Completed "${task.title}"`);
      } else {
        toast.success(`Updated "${task.title}"`);
      }
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to update task'));
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      taskService.updateTaskStatus(id, status),
    onSuccess: (task) => {
      invalidate();
      if (task.status === 'COMPLETED') {
        toast.success(`Marked "${task.title}" as completed`);
      } else {
        toast.success(`Moved "${task.title}" to ${task.status.replace('_', ' ')}`);
      }
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to update task status'));
    },
  });

  const deleteTask = useMutation({
    mutationFn: (id: string) => taskService.deleteTask(id),
    onSuccess: () => {
      invalidate();
      toast.success('Task deleted');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to delete task'));
    },
  });

  return {
    createTask,
    updateTask,
    updateStatus,
    deleteTask,
  };
}

