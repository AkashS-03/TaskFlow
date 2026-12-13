import { Prisma, Priority, TaskStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { emitToUser } from './socket.service.js';
import type {
  CreateTaskInput,
  ListTasksQuery,
  UpdateTaskInput,
} from '../validators/task.validator.js';

const taskInclude = {
  categoryRef: {
    select: {
      id: true,
      name: true,
      color: true,
    },
  },
  tags: {
    include: {
      tag: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
} satisfies Prisma.TaskInclude;

type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

export function formatTask(task: TaskWithRelations) {
  return {
    id: task.id,
    userId: task.userId,
    title: task.title,
    description: task.description,
    category: task.categoryRef?.name ?? task.category,
    categoryId: task.categoryId,
    categoryColor: task.categoryRef?.color ?? null,
    priority: task.priority,
    status: task.status,
    startDate: task.startDate,
    dueDate: task.dueDate,
    completedAt: task.completedAt,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    tags: task.tags.map((t) => t.tag.name),
  };
}

const PRIORITY_WEIGHT: Record<Priority, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  URGENT: 4,
};

async function resolveCategory(
  userId: string,
  category?: string | null,
  categoryId?: string | null,
): Promise<{ category: string | null; categoryId: string | null }> {
  if (categoryId) {
    const found = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!found || found.userId !== userId) {
      throw new NotFoundError('Selected category was not found');
    }
    return { category: found.name, categoryId: found.id };
  }

  if (category && category.trim().length > 0) {
    const trimmed = category.trim();
    const found = await prisma.category.findFirst({
      where: {
        userId,
        name: { equals: trimmed, mode: 'insensitive' },
      },
    });
    if (found) {
      return { category: found.name, categoryId: found.id };
    }
    return { category: trimmed, categoryId: null };
  }

  return { category: null, categoryId: null };
}

async function resolveTagIds(userId: string, tagNames: string[]): Promise<string[]> {
  const uniqueNames = Array.from(
    new Set(tagNames.map((name) => name.trim()).filter(Boolean)),
  );
  if (uniqueNames.length === 0) return [];

  const tagIds: string[] = [];
  for (const name of uniqueNames) {
    const tag = await prisma.tag.upsert({
      where: {
        userId_name: { userId, name },
      },
      update: {},
      create: { userId, name },
    });
    tagIds.push(tag.id);
  }
  return tagIds;
}

export async function listTasks(userId: string, query: ListTasksQuery) {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  const where: Prisma.TaskWhereInput = { userId };

  if (query.status) {
    where.status = query.status;
  }

  if (query.priority) {
    where.priority = query.priority;
  }

  if (query.category) {
    where.category = { equals: query.category, mode: 'insensitive' };
  }

  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
      { category: { contains: query.search, mode: 'insensitive' } },
      {
        tags: {
          some: {
            tag: {
              name: { contains: query.search, mode: 'insensitive' },
            },
          },
        },
      },
    ];
  }

  switch (query.view) {
    case 'my-day':
      where.dueDate = { gte: startOfToday, lte: endOfToday };
      break;
    case 'upcoming':
      where.dueDate = { gt: endOfToday };
      where.status = { not: TaskStatus.COMPLETED };
      break;
    case 'completed':
      where.status = TaskStatus.COMPLETED;
      break;
    case 'overdue':
      where.dueDate = { lt: now };
      where.status = { not: TaskStatus.COMPLETED };
      break;
    case 'all':
    default:
      break;
  }

  if (query.from || query.to) {
    const existingDueDate =
      typeof where.dueDate === 'object' && where.dueDate !== null
        ? (where.dueDate as Prisma.DateTimeNullableFilter)
        : {};
    where.dueDate = {
      ...existingDueDate,
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };
  }

  const page = query.page;
  const limit = query.limit;
  const skip = (page - 1) * limit;

  if (query.sortBy === 'priority') {
    const allMatching = await prisma.task.findMany({
      where,
      include: taskInclude,
    });

    allMatching.sort((a, b) => {
      const diff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (diff !== 0) {
        return query.sortOrder === 'asc' ? diff : -diff;
      }
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    const total = allMatching.length;
    const paginated = allMatching.slice(skip, skip + limit).map(formatTask);
    return {
      tasks: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  const orderBy: Prisma.TaskOrderByWithRelationInput[] =
    query.sortBy === 'dueDate'
      ? [{ dueDate: { sort: query.sortOrder, nulls: 'last' } }, { createdAt: 'desc' }]
      : [{ createdAt: query.sortOrder }];

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      include: taskInclude,
      orderBy,
      skip,
      take: limit,
    }),
    prisma.task.count({ where }),
  ]);

  return {
    tasks: tasks.map(formatTask),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getTaskById(userId: string, taskId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: taskInclude,
  });

  if (!task) {
    throw new NotFoundError('Task not found');
  }

  if (task.userId !== userId) {
    throw new ForbiddenError('You do not have permission to access this task');
  }

  return formatTask(task);
}

export async function createTask(userId: string, input: CreateTaskInput) {
  const resolvedCategory = await resolveCategory(userId, input.category, input.categoryId);
  const tagIds = await resolveTagIds(userId, input.tags ?? []);

  const isCompleted = input.status === TaskStatus.COMPLETED;

  const task = await prisma.task.create({
    data: {
      userId,
      title: input.title,
      description: input.description ?? null,
      category: resolvedCategory.category,
      categoryId: resolvedCategory.categoryId,
      priority: input.priority,
      status: input.status,
      startDate: input.startDate ?? null,
      dueDate: input.dueDate ?? null,
      completedAt: isCompleted ? new Date() : null,
      tags:
        tagIds.length > 0
          ? {
              create: tagIds.map((tagId) => ({ tagId })),
            }
          : undefined,
    },
    include: taskInclude,
  });

  const formatted = formatTask(task);
  emitToUser(userId, 'task:created', formatted);
  return formatted;
}

export async function updateTask(userId: string, taskId: string, input: UpdateTaskInput) {
  const existing = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!existing) {
    throw new NotFoundError('Task not found');
  }

  if (existing.userId !== userId) {
    throw new ForbiddenError('You do not have permission to update this task');
  }

  let categoryUpdate: { category?: string | null; categoryId?: string | null } = {};
  if (input.category !== undefined || input.categoryId !== undefined) {
    categoryUpdate = await resolveCategory(userId, input.category, input.categoryId);
  }

  let completedAtUpdate: Date | null | undefined;
  if (input.status !== undefined) {
    if (input.status === TaskStatus.COMPLETED) {
      completedAtUpdate = existing.completedAt ?? new Date();
    } else {
      completedAtUpdate = null;
    }
  }

  let tagUpdate: Prisma.TaskTagUpdateManyWithoutTaskNestedInput | undefined;
  if (input.tags !== undefined) {
    const tagIds = await resolveTagIds(userId, input.tags);
    tagUpdate = {
      deleteMany: {},
      create: tagIds.map((tagId) => ({ tagId })),
    };
  }

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...categoryUpdate,
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
      ...(completedAtUpdate !== undefined ? { completedAt: completedAtUpdate } : {}),
      ...(tagUpdate ? { tags: tagUpdate } : {}),
    },
    include: taskInclude,
  });

  const formatted = formatTask(updated);
  emitToUser(userId, 'task:updated', formatted);
  return formatted;
}

export async function updateTaskStatus(
  userId: string,
  taskId: string,
  status: TaskStatus,
) {
  const existing = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!existing) {
    throw new NotFoundError('Task not found');
  }

  if (existing.userId !== userId) {
    throw new ForbiddenError('You do not have permission to update this task');
  }

  const completedAt =
    status === TaskStatus.COMPLETED ? (existing.completedAt ?? new Date()) : null;

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      status,
      completedAt,
    },
    include: taskInclude,
  });

  const formatted = formatTask(updated);
  emitToUser(userId, 'task:updated', formatted);
  return formatted;
}

export async function deleteTask(userId: string, taskId: string) {
  const existing = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!existing) {
    throw new NotFoundError('Task not found');
  }

  if (existing.userId !== userId) {
    throw new ForbiddenError('You do not have permission to delete this task');
  }

  await prisma.task.delete({ where: { id: taskId } });
  emitToUser(userId, 'task:deleted', { id: taskId });
}

