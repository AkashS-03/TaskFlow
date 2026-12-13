import type { NextFunction, Request, Response } from 'express';
import {
  getDashboardProductivity,
  getDashboardStats,
} from '../services/dashboard.service.js';

export async function stats(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await getDashboardStats(req.user!.id);
    res.status(200).json({ success: true, stats: data });
  } catch (error) {
    next(error);
  }
}

export async function productivity(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await getDashboardProductivity(req.user!.id);
    res.status(200).json({ success: true, productivity: data });
  } catch (error) {
    next(error);
  }
}

