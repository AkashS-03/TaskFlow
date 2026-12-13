import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../utils/errors.js';
import type {
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '../validators/auth.validator.js';

const SALT_ROUNDS = 12;

const DEFAULT_CATEGORIES = [
  { name: 'Work', color: '#3B82F6' },
  { name: 'Engineering', color: '#8B5CF6' },
  { name: 'Personal', color: '#10B981' },
  { name: 'Design', color: '#F59E0B' },
];

export function signAuthToken(user: { id: string; email: string }): string {
  return jwt.sign({ sub: user.id, email: user.email }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function registerUser(input: RegisterInput) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      categories: {
        createMany: {
          data: DEFAULT_CATEGORIES,
        },
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const token = signAuthToken(user);
  return { user, token };
}

export async function loginUser(input: LoginInput) {
  const userWithHash = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!userWithHash) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const isValid = await bcrypt.compare(input.password, userWithHash.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const user = {
    id: userWithHash.id,
    name: userWithHash.name,
    email: userWithHash.email,
    createdAt: userWithHash.createdAt,
    updatedAt: userWithHash.updatedAt,
  };

  const token = signAuthToken(user);
  return { user, token };
}

export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return user;
}

export async function updateUserProfile(userId: string, input: UpdateProfileInput) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!existing) {
    throw new NotFoundError('User not found');
  }

  if (input.email && input.email !== existing.email) {
    const emailTaken = await prisma.user.findUnique({
      where: { email: input.email },
    });
    if (emailTaken) {
      throw new ConflictError('That email address is already in use');
    }
  }

  let newPasswordHash: string | undefined;
  if (input.newPassword) {
    if (!input.currentPassword) {
      throw new BadRequestError('Current password is required to set a new password');
    }
    const matches = await bcrypt.compare(input.currentPassword, existing.passwordHash);
    if (!matches) {
      throw new BadRequestError('Current password is incorrect');
    }
    newPasswordHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(newPasswordHash ? { passwordHash: newPasswordHash } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const token = signAuthToken(updated);
  return { user: updated, token };
}

