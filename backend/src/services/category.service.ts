import { prisma } from '../config/prisma.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import { emitToUser } from './socket.service.js';
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from '../validators/category.validator.js';

export async function listCategories(userId: string) {
  const categories = await prisma.category.findMany({
    where: { userId },
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { tasks: true },
      },
    },
  });

  return categories.map((cat) => ({
    id: cat.id,
    userId: cat.userId,
    name: cat.name,
    color: cat.color,
    createdAt: cat.createdAt,
    taskCount: cat._count.tasks,
  }));
}

export async function createCategory(userId: string, input: CreateCategoryInput) {
  const duplicate = await prisma.category.findFirst({
    where: {
      userId,
      name: { equals: input.name, mode: 'insensitive' },
    },
  });

  if (duplicate) {
    throw new ConflictError('A category with this name already exists');
  }

  const category = await prisma.category.create({
    data: {
      userId,
      name: input.name,
      color: input.color,
    },
  });

  // Link any existing tasks using this category name
  await prisma.task.updateMany({
    where: {
      userId,
      category: { equals: category.name, mode: 'insensitive' },
      categoryId: null,
    },
    data: {
      categoryId: category.id,
      category: category.name,
    },
  });

  const payload = { ...category, taskCount: 0 };
  emitToUser(userId, 'category:updated', payload);
  return payload;
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  input: UpdateCategoryInput,
) {
  const existing = await prisma.category.findUnique({
    where: { id: categoryId },
  });

  if (!existing) {
    throw new NotFoundError('Category not found');
  }

  if (existing.userId !== userId) {
    throw new ForbiddenError('You do not have permission to update this category');
  }

  if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    const duplicate = await prisma.category.findFirst({
      where: {
        userId,
        name: { equals: input.name, mode: 'insensitive' },
        id: { not: categoryId },
      },
    });
    if (duplicate) {
      throw new ConflictError('Another category with this name already exists');
    }
  }

  const updated = await prisma.category.update({
    where: { id: categoryId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    },
    include: {
      _count: {
        select: { tasks: true },
      },
    },
  });

  if (input.name !== undefined) {
    await prisma.task.updateMany({
      where: { userId, categoryId },
      data: { category: updated.name },
    });
  }

  const payload = {
    id: updated.id,
    userId: updated.userId,
    name: updated.name,
    color: updated.color,
    createdAt: updated.createdAt,
    taskCount: updated._count.tasks,
  };
  emitToUser(userId, 'category:updated', payload);
  return payload;
}

export async function deleteCategory(userId: string, categoryId: string) {
  const existing = await prisma.category.findUnique({
    where: { id: categoryId },
  });

  if (!existing) {
    throw new NotFoundError('Category not found');
  }

  if (existing.userId !== userId) {
    throw new ForbiddenError('You do not have permission to delete this category');
  }

  await prisma.$transaction([
    prisma.task.updateMany({
      where: { userId, categoryId },
      data: { categoryId: null, category: null },
    }),
    prisma.category.delete({
      where: { id: categoryId },
    }),
  ]);

  emitToUser(userId, 'category:deleted', { id: categoryId });
}

