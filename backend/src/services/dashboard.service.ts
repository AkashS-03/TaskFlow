import { Priority, TaskStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { formatTask } from './task.service.js';

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function getDashboardStats(userId: string) {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const taskInclude = {
    categoryRef: { select: { id: true, name: true, color: true } },
    tags: { include: { tag: { select: { id: true, name: true } } } },
  };

  const [
    totalTasks,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    overdueTasks,
    recentTasksRaw,
    upcomingDeadlinesRaw,
  ] = await Promise.all([
    prisma.task.count({ where: { userId } }),
    prisma.task.count({ where: { userId, status: TaskStatus.COMPLETED } }),
    prisma.task.count({ where: { userId, status: TaskStatus.TODO } }),
    prisma.task.count({ where: { userId, status: TaskStatus.IN_PROGRESS } }),
    prisma.task.count({
      where: {
        userId,
        status: { not: TaskStatus.COMPLETED },
        dueDate: { lt: now },
      },
    }),
    prisma.task.findMany({
      where: { userId },
      include: taskInclude,
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.task.findMany({
      where: {
        userId,
        status: { not: TaskStatus.COMPLETED },
        dueDate: { gte: startOfToday },
      },
      include: taskInclude,
      orderBy: { dueDate: 'asc' },
      take: 6,
    }),
  ]);

  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    overdueTasks,
    completionPercentage,
    recentTasks: recentTasksRaw.map(formatTask),
    upcomingDeadlines: upcomingDeadlinesRaw.map(formatTask),
  };
}

export async function getDashboardProductivity(userId: string) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const tasks = await prisma.task.findMany({
    where: { userId },
    select: {
      id: true,
      priority: true,
      status: true,
      category: true,
      createdAt: true,
      completedAt: true,
    },
  });

  // Weekly productivity: last 7 days
  const weeklyMap = new Map<string, { date: string; label: string; completed: number; created: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const key = toDateKey(d);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    weeklyMap.set(key, { date: key, label, completed: 0, created: 0 });
  }

  // Monthly productivity: last 30 days
  const monthlyMap = new Map<string, { date: string; label: string; completed: number; created: number }>();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const key = toDateKey(d);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    monthlyMap.set(key, { date: key, label, completed: 0, created: 0 });
  }

  const priorityCounts: Record<Priority, number> = {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
    URGENT: 0,
  };

  const statusCounts: Record<TaskStatus, number> = {
    TODO: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
  };

  const categoryMap = new Map<string, number>();

  for (const task of tasks) {
    priorityCounts[task.priority] += 1;
    statusCounts[task.status] += 1;

    const catName = task.category || 'Uncategorized';
    categoryMap.set(catName, (categoryMap.get(catName) ?? 0) + 1);

    const createdKey = toDateKey(task.createdAt);
    const weeklyCreated = weeklyMap.get(createdKey);
    if (weeklyCreated) weeklyCreated.created += 1;
    const monthlyCreated = monthlyMap.get(createdKey);
    if (monthlyCreated) monthlyCreated.created += 1;

    if (task.completedAt) {
      const completedKey = toDateKey(task.completedAt);
      const weeklyCompleted = weeklyMap.get(completedKey);
      if (weeklyCompleted) weeklyCompleted.completed += 1;
      const monthlyCompleted = monthlyMap.get(completedKey);
      if (monthlyCompleted) monthlyCompleted.completed += 1;
    }
  }

  const weeklyProductivity = Array.from(weeklyMap.values());
  const monthlyProductivity = Array.from(monthlyMap.values());

  // Completion trend: cumulative completed & completion rate over the last 14 days
  const completionTrend = monthlyProductivity.slice(-14).map((entry) => ({
    date: entry.date,
    label: entry.label,
    completed: entry.completed,
    created: entry.created,
    efficiency:
      entry.created === 0
        ? entry.completed > 0
          ? 100
          : 0
        : Math.min(100, Math.round((entry.completed / entry.created) * 100)),
  }));

  const priorityDistribution = [
    { name: 'Low', key: 'LOW', value: priorityCounts.LOW, color: '#64748B' },
    { name: 'Medium', key: 'MEDIUM', value: priorityCounts.MEDIUM, color: '#3B82F6' },
    { name: 'High', key: 'HIGH', value: priorityCounts.HIGH, color: '#F59E0B' },
    { name: 'Urgent', key: 'URGENT', value: priorityCounts.URGENT, color: '#EF4444' },
  ];

  const statusDistribution = [
    { name: 'To Do', key: 'TODO', value: statusCounts.TODO, color: '#64748B' },
    { name: 'In Progress', key: 'IN_PROGRESS', value: statusCounts.IN_PROGRESS, color: '#8B5CF6' },
    { name: 'Completed', key: 'COMPLETED', value: statusCounts.COMPLETED, color: '#10B981' },
  ];

  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    weeklyProductivity,
    monthlyProductivity,
    completionTrend,
    priorityDistribution,
    statusDistribution,
    categoryBreakdown,
    summary: {
      totalTasks: tasks.length,
      completedTasks: statusCounts.COMPLETED,
      completionRate:
        tasks.length === 0 ? 0 : Math.round((statusCounts.COMPLETED / tasks.length) * 100),
      completedLast7Days: weeklyProductivity.reduce((sum, d) => sum + d.completed, 0),
      completedLast30Days: monthlyProductivity.reduce((sum, d) => sum + d.completed, 0),
    },
  };
}

