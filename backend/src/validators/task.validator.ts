import { z } from 'zod';

export const priorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
export const taskStatusEnum = z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']);

const optionalDateSchema = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) {
      throw new Error('Invalid date format');
    }
    return d;
  });

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Task title is required')
    .max(200, 'Task title must be at most 200 characters'),
  description: z
    .string()
    .trim()
    .max(5000, 'Description must be at most 5000 characters')
    .optional()
    .nullable(),
  category: z.string().trim().max(60).optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  priority: priorityEnum.default('MEDIUM'),
  status: taskStatusEnum.default('TODO'),
  startDate: optionalDateSchema,
  dueDate: optionalDateSchema,
  tags: z
    .array(z.string().trim().min(1).max(32))
    .max(15, 'Maximum 15 tags per task')
    .optional()
    .default([]),
});

export const updateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Task title cannot be empty')
    .max(200, 'Task title must be at most 200 characters')
    .optional(),
  description: z
    .string()
    .trim()
    .max(5000, 'Description must be at most 5000 characters')
    .optional()
    .nullable(),
  category: z.string().trim().max(60).optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  priority: priorityEnum.optional(),
  status: taskStatusEnum.optional(),
  startDate: optionalDateSchema,
  dueDate: optionalDateSchema,
  tags: z.array(z.string().trim().min(1).max(32)).max(15).optional(),
});

export const updateTaskStatusSchema = z.object({
  status: taskStatusEnum,
});

export const taskIdParamSchema = z.object({
  id: z.string().uuid('Invalid task ID'),
});

export const listTasksQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: taskStatusEnum.optional(),
  priority: priorityEnum.optional(),
  category: z.string().trim().optional(),
  view: z.enum(['all', 'my-day', 'upcoming', 'completed', 'overdue']).optional().default('all'),
  sortBy: z.enum(['createdAt', 'dueDate', 'priority']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(200).optional().default(50),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

