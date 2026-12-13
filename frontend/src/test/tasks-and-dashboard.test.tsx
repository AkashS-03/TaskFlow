import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { DashboardPage } from '@/pages/DashboardPage';
import { TasksPage } from '@/pages/TasksPage';
import { authService } from '@/services/auth.service';
import { dashboardService } from '@/services/dashboard.service';
import { taskService } from '@/services/task.service';
import { categoryService } from '@/services/category.service';
import type { Task } from '@/types';

vi.mock('@/services/auth.service', () => ({
  authService: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
  },
}));

vi.mock('@/services/dashboard.service', () => ({
  dashboardService: {
    getStats: vi.fn(),
    getProductivity: vi.fn(),
  },
}));

vi.mock('@/services/task.service', () => ({
  taskService: {
    getTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    updateTaskStatus: vi.fn(),
    deleteTask: vi.fn(),
  },
}));

vi.mock('@/services/category.service', () => ({
  categoryService: {
    getCategories: vi.fn(),
  },
}));

const sampleTask: Task = {
  id: 't1',
  userId: 'u1',
  title: 'Finalize API documentation',
  description: 'Document all REST endpoints',
  category: 'Engineering',
  categoryId: 'c1',
  categoryColor: '#8B5CF6',
  priority: 'HIGH',
  status: 'TODO',
  startDate: null,
  dueDate: new Date(Date.now() + 86_400_000).toISOString(),
  completedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  tags: ['docs'],
};

function wrapper(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('Dashboard & Tasks UI Flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authService.getMe).mockResolvedValue({
      id: 'u1',
      name: 'Alex Morgan',
      email: 'alex@taskflow.dev',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    vi.mocked(categoryService.getCategories).mockResolvedValue([
      {
        id: 'c1',
        userId: 'u1',
        name: 'Engineering',
        color: '#8B5CF6',
        createdAt: new Date().toISOString(),
      },
    ]);
  });

  it('renders DashboardPage with real stats and welcome message', async () => {
    vi.mocked(dashboardService.getStats).mockResolvedValue({
      totalTasks: 8,
      completedTasks: 5,
      pendingTasks: 2,
      inProgressTasks: 1,
      overdueTasks: 1,
      completionPercentage: 63,
      recentTasks: [sampleTask],
      upcomingDeadlines: [sampleTask],
    });
    vi.mocked(dashboardService.getProductivity).mockResolvedValue({
      weeklyProductivity: [
        { date: '2026-12-12', label: 'Sat', completed: 2, created: 3 },
      ],
      monthlyProductivity: [],
      completionTrend: [],
      priorityDistribution: [],
      statusDistribution: [],
      categoryBreakdown: [],
      summary: {
        totalTasks: 8,
        completedTasks: 5,
        completionRate: 63,
        completedLast7Days: 5,
        completedLast30Days: 5,
      },
    });

    wrapper(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Welcome back, Alex Morgan')).toBeInTheDocument();
    });
    expect(screen.getByText('63%')).toBeInTheDocument();
    expect(screen.getAllByText('Finalize API documentation').length).toBeGreaterThan(0);
  });

  it('supports task completion toggle and delete confirmation in TasksPage', async () => {
    const user = userEvent.setup();
    vi.mocked(taskService.getTasks).mockResolvedValue({
      tasks: [sampleTask],
      pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
    });
    vi.mocked(taskService.updateTaskStatus).mockResolvedValue({
      ...sampleTask,
      status: 'COMPLETED',
    });
    vi.mocked(taskService.deleteTask).mockResolvedValue();

    wrapper(<TasksPage />);

    await waitFor(() => {
      expect(screen.getByText('Finalize API documentation')).toBeInTheDocument();
    });

    await user.click(screen.getByLabelText('Complete Finalize API documentation'));
    await waitFor(() => {
      expect(taskService.updateTaskStatus).toHaveBeenCalledWith('t1', 'COMPLETED');
    });

    await user.click(screen.getByLabelText('Delete Finalize API documentation'));
    expect(screen.getByText('Delete task')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => {
      expect(taskService.deleteTask).toHaveBeenCalledWith('t1');
    });
  });
});

