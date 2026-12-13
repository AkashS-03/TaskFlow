import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import {
  getUserProfile,
  loginUser,
  registerUser,
  updateUserProfile,
} from '../services/auth.service.js';

function getCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { user, token } = await registerUser(req.body);
    res.cookie(env.COOKIE_NAME, token, getCookieOptions());
    res.status(201).json({ success: true, user });
  } catch (error) {
    next(error);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { user, token } = await loginUser(req.body);
    res.cookie(env.COOKIE_NAME, token, getCookieOptions());
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
}

export function logout(_req: Request, res: Response): void {
  const isProd = env.NODE_ENV === 'production';
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
}

export async function me(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await getUserProfile(req.user!.id);
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { user, token } = await updateUserProfile(req.user!.id, req.body);
    res.cookie(env.COOKIE_NAME, token, getCookieOptions());
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
}

