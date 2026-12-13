export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
export type TaskViewMode = 'all' | 'my-day' | 'upcoming' | 'completed' | 'overdue';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  color: string;
  createdAt: string;
  taskCount?: number;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  category: string | null;
  categoryId: string | null;
  categoryColor: string | null;
  priority: Priority;
  status: TaskStatus;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  tags: string[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TaskListResponse {
  tasks: Task[];
  pagination: Pagination;
}

export interface TaskFilters {
  search?: string;
  status?: TaskStatus | '';
  priority?: Priority | '';
  category?: string;
  view?: TaskViewMode;
  sortBy?: 'createdAt' | 'dueDate' | 'priority';
  sortOrder?: 'asc' | 'desc';
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface TaskPayload {
  title: string;
  description?: string | null;
  category?: string | null;
  categoryId?: string | null;
  priority: Priority;
  status: TaskStatus;
  startDate?: string | null;
  dueDate?: string | null;
  tags?: string[];
}

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  completionPercentage: number;
  recentTasks: Task[];
  upcomingDeadlines: Task[];
}

export interface ProductivityPoint {
  date: string;
  label: string;
  completed: number;
  created: number;
  efficiency?: number;
}

export interface DistributionPoint {
  name: string;
  key: string;
  value: number;
  color: string;
}

export interface CategoryBreakdownPoint {
  name: string;
  count: number;
}

export interface ProductivityData {
  weeklyProductivity: ProductivityPoint[];
  monthlyProductivity: ProductivityPoint[];
  completionTrend: ProductivityPoint[];
  priorityDistribution: DistributionPoint[];
  statusDistribution: DistributionPoint[];
  categoryBreakdown: CategoryBreakdownPoint[];
  summary: {
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    completedLast7Days: number;
    completedLast30Days: number;
  };
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

