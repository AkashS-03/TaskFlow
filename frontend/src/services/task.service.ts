import { api } from '@/lib/api';
import type {
  Task,
  TaskFilters,
  TaskListResponse,
  TaskPayload,
  TaskStatus,
} from '@/types';

export const taskService = {
  async getTasks(filters: TaskFilters = {}): Promise<TaskListResponse> {
    const params: Record<string, string | number> = {};
    if (filters.search) params.search = filters.search;
    if (filters.status) params.status = filters.status;
    if (filters.priority) params.priority = filters.priority;
    if (filters.category) params.category = filters.category;
    if (filters.view) params.view = filters.view;
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;
    if (filters.from) params.from = filters.from;
    if (filters.to) params.to = filters.to;
    if (filters.page) params.page = filters.page;
    if (filters.limit) params.limit = filters.limit;

    const { data } = await api.get<TaskListResponse>('/tasks', { params });
    return { tasks: data.tasks, pagination: data.pagination };
  },

  async getTask(id: string): Promise<Task> {
    const { data } = await api.get<{ task: Task }>(`/tasks/${id}`);
    return data.task;
  },

  async createTask(payload: TaskPayload): Promise<Task> {
    const { data } = await api.post<{ task: Task }>('/tasks', payload);
    return data.task;
  },

  async updateTask(id: string, payload: Partial<TaskPayload>): Promise<Task> {
    const { data } = await api.put<{ task: Task }>(`/tasks/${id}`, payload);
    return data.task;
  },

  async updateTaskStatus(id: string, status: TaskStatus): Promise<Task> {
    const { data } = await api.patch<{ task: Task }>(`/tasks/${id}/status`, {
      status,
    });
    return data.task;
  },

  async deleteTask(id: string): Promise<void> {
    await api.delete(`/tasks/${id}`);
  },
};

