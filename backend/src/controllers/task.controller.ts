import type { NextFunction, Request, Response } from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
  updateTaskStatus,
} from '../services/task.service.js';
import type { ListTasksQuery } from '../validators/task.validator.js';

export async function getTasks(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await listTasks(req.user!.id, req.query as unknown as ListTasksQuery);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function getTask(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const task = await getTaskById(req.user!.id, String(req.params.id));
    res.status(200).json({ success: true, task });
  } catch (error) {
    next(error);
  }
}

export async function postTask(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const task = await createTask(req.user!.id, req.body);
    res.status(201).json({ success: true, task });
  } catch (error) {
    next(error);
  }
}

export async function putTask(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const task = await updateTask(req.user!.id, String(req.params.id), req.body);
    res.status(200).json({ success: true, task });
  } catch (error) {
    next(error);
  }
}

export async function patchTaskStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const task = await updateTaskStatus(req.user!.id, String(req.params.id), req.body.status);
    res.status(200).json({ success: true, task });
  } catch (error) {
    next(error);
  }
}

export async function removeTask(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteTask(req.user!.id, String(req.params.id));
    res.status(200).json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
}
