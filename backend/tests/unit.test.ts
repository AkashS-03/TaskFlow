import { describe, expect, it, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { signAuthToken } from '../src/services/auth.service.js';
import { getTaskById, updateTask, deleteTask } from '../src/services/task.service.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
} from '../src/validators/task.validator.js';
import { registerSchema, updateProfileSchema } from '../src/validators/auth.validator.js';

const app = createApp();

describe('Backend Validators, Auth Middleware & Authorization Unit Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates registration and profile schemas strictly', () => {
    expect(
      registerSchema.safeParse({
        name: 'Alex',
        email: 'ALEX@TaskFlow.dev',
        password: 'Password123!',
      }).success,
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        name: 'A',
        email: 'bad-email',
        password: '123',
      }).success,
    ).toBe(false);

    const missingCurrent = updateProfileSchema.safeParse({
      newPassword: 'NewPassword123!',
    });
    expect(missingCurrent.success).toBe(false);
  });

  it('validates task creation and query schemas', () => {
    const parsed = createTaskSchema.parse({
      title: 'Ship TaskFlow',
      priority: 'URGENT',
      status: 'IN_PROGRESS',
      dueDate: '2026-12-20T23:59:59.000Z',
      tags: ['release', 'api'],
    });

    expect(parsed.title).toBe('Ship TaskFlow');
    expect(parsed.dueDate).toBeInstanceOf(Date);
    expect(parsed.tags).toEqual(['release', 'api']);

    const query = listTasksQuerySchema.parse({
      view: 'my-day',
      sortBy: 'priority',
      sortOrder: 'desc',
    });
    expect(query.view).toBe('my-day');
    expect(query.page).toBe(1);
    expect(query.limit).toBe(50);
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const [meRes, tasksRes, statsRes, catRes] = await Promise.all([
      request(app).get('/api/auth/me'),
      request(app).get('/api/tasks'),
      request(app).get('/api/dashboard/stats'),
      request(app).get('/api/categories'),
    ]);

    expect(meRes.status).toBe(401);
    expect(tasksRes.status).toBe(401);
    expect(statsRes.status).toBe(401);
    expect(catRes.status).toBe(401);
  });

  it('rejects malformed registration payload with 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'X',
      email: 'not-an-email',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('enforces user ownership on task read, update, and delete', async () => {
    const findUniqueSpy = vi.spyOn(prisma.task, 'findUnique').mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      userId: 'owner-user-id',
      title: 'Private Task',
      description: null,
      category: null,
      categoryId: null,
      priority: 'HIGH',
      status: 'TODO',
      startDate: null,
      dueDate: null,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      categoryRef: null,
      tags: [],
    } as never);

    await expect(
      getTaskById('other-user-id', '11111111-1111-4111-8111-111111111111'),
    ).rejects.toThrow('You do not have permission to access this task');

    await expect(
      updateTask('other-user-id', '11111111-1111-4111-8111-111111111111', {
        title: 'Tamper',
      }),
    ).rejects.toThrow('You do not have permission to update this task');

    await expect(
      deleteTask('other-user-id', '11111111-1111-4111-8111-111111111111'),
    ).rejects.toThrow('You do not have permission to delete this task');

    expect(findUniqueSpy).toHaveBeenCalledTimes(3);
  });

  it('authenticates valid signed JWT cookie on /api/auth/me', async () => {
    const mockUser = {
      id: 'user-123',
      name: 'Alex Morgan',
      email: 'alex@taskflow.dev',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(mockUser as never);

    const token = signAuthToken({ id: mockUser.id, email: mockUser.email });
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`taskflow_token=${token}`]);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('alex@taskflow.dev');
  });
});

