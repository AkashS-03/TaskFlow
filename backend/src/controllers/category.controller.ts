import type { NextFunction, Request, Response } from 'express';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/category.service.js';

export async function getCategories(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const categories = await listCategories(req.user!.id);
    res.status(200).json({ success: true, categories });
  } catch (error) {
    next(error);
  }
}

export async function postCategory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const category = await createCategory(req.user!.id, req.body);
    res.status(201).json({ success: true, category });
  } catch (error) {
    next(error);
  }
}

export async function putCategory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const category = await updateCategory(req.user!.id, String(req.params.id), req.body);
    res.status(200).json({ success: true, category });
  } catch (error) {
    next(error);
  }
}

export async function removeCategory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteCategory(req.user!.id, String(req.params.id));
    res.status(200).json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    next(error);
  }
}
