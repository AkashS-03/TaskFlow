import { z } from 'zod';

const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Category name is required')
    .max(50, 'Category name must be at most 50 characters'),
  color: z
    .string()
    .trim()
    .regex(hexColorRegex, 'Color must be a valid hex code (e.g. #3B82F6)')
    .default('#3B82F6'),
});

export const updateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Category name cannot be empty')
    .max(50, 'Category name must be at most 50 characters')
    .optional(),
  color: z
    .string()
    .trim()
    .regex(hexColorRegex, 'Color must be a valid hex code (e.g. #3B82F6)')
    .optional(),
});

export const categoryIdParamSchema = z.object({
  id: z.string().uuid('Invalid category ID'),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

