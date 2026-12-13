import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

const app = createApp();

async function resetDb() {
  await prisma.taskTag.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.task.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
}

describe('Auth API', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await resetDb();
    await prisma.$disconnect();
  });

  it('registers a user, hashes password, sets HTTP-only cookie, and returns profile', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Taylor Swift',
      email: 'taylor@taskflow.dev',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('taylor@taskflow.dev');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'][0]).toContain('HttpOnly');

    const dbUser = await prisma.user.findUnique({
      where: { email: 'taylor@taskflow.dev' },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser?.passwordHash).not.toBe('Password123!');
  });

  it('prevents duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'dup@taskflow.dev',
      password: 'Password123!',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'dup@taskflow.dev',
      password: 'Password123!',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('CONFLICT');
  });

  it('rejects invalid login credentials and allows valid login', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Jordan Lee',
      email: 'jordan@taskflow.dev',
      password: 'Password123!',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'jordan@taskflow.dev',
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);

    const agent = request.agent(app);
    const goodLogin = await agent.post('/api/auth/login').send({
      email: 'jordan@taskflow.dev',
      password: 'Password123!',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.user.name).toBe('Jordan Lee');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('jordan@taskflow.dev');

    const updateRes = await agent.put('/api/auth/me').send({
      name: 'Jordan Updated',
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.user.name).toBe('Jordan Updated');

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('returns 401 when accessing /api/auth/me without session', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

