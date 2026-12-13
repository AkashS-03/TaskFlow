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

async function createAuthenticatedAgent(name: string, email: string) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  expect(res.status).toBe(201);
  return { agent, user: res.body.user };
}

describe('Tasks, Categories & Dashboard API', () => {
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

  it('blocks unauthenticated access to protected endpoints', async () => {
    const [tasksRes, statsRes, catRes] = await Promise.all([
      request(app).get('/api/tasks'),
      request(app).get('/api/dashboard/stats'),
      request(app).get('/api/categories'),
    ]);

    expect(tasksRes.status).toBe(401);
    expect(statsRes.status).toBe(401);
    expect(catRes.status).toBe(401);
  });

  it('performs full task CRUD, status transitions, filtering, and dashboard stats', async () => {
    const { agent } = await createAuthenticatedAgent('Alice', 'alice@taskflow.dev');

    // Create category
    const catRes = await agent.post('/api/categories').send({
      name: 'Backend',
      color: '#8B5CF6',
    });
    expect(catRes.status).toBe(201);
    const categoryId = catRes.body.category.id;

    // Create tasks
    const pastDate = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

    const createOne = await agent.post('/api/tasks').send({
      title: 'Implement REST API',
      description: 'Build Express routes with Zod validation',
      categoryId,
      priority: 'URGENT',
      status: 'IN_PROGRESS',
      dueDate: futureDate,
      tags: ['api', 'express'],
    });
    expect(createOne.status).toBe(201);
    expect(createOne.body.task.tags).toEqual(expect.arrayContaining(['api', 'express']));
    expect(createOne.body.task.category).toBe('Backend');
    const taskId = createOne.body.task.id;

    const createTwo = await agent.post('/api/tasks').send({
      title: 'Overdue Security Audit',
      priority: 'HIGH',
      status: 'TODO',
      dueDate: pastDate,
    });
    expect(createTwo.status).toBe(201);

    // Search & filter
    const searchRes = await agent.get('/api/tasks?search=REST');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.tasks).toHaveLength(1);
    expect(searchRes.body.tasks[0].id).toBe(taskId);

    const overdueRes = await agent.get('/api/tasks?view=overdue');
    expect(overdueRes.status).toBe(200);
    expect(overdueRes.body.tasks).toHaveLength(1);
    expect(overdueRes.body.tasks[0].title).toBe('Overdue Security Audit');

    // Update task
    const updateRes = await agent.put(`/api/tasks/${taskId}`).send({
      title: 'Implement REST API v2',
      priority: 'HIGH',
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.task.title).toBe('Implement REST API v2');

    // Patch status to COMPLETED sets completedAt
    const patchRes = await agent
      .patch(`/api/tasks/${taskId}/status`)
      .send({ status: 'COMPLETED' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.task.status).toBe('COMPLETED');
    expect(patchRes.body.task.completedAt).not.toBeNull();

    // Dashboard stats & productivity
    const statsRes = await agent.get('/api/dashboard/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.stats.totalTasks).toBe(2);
    expect(statsRes.body.stats.completedTasks).toBe(1);
    expect(statsRes.body.stats.overdueTasks).toBe(1);
    expect(statsRes.body.stats.completionPercentage).toBe(50);

    const prodRes = await agent.get('/api/dashboard/productivity');
    expect(prodRes.status).toBe(200);
    expect(prodRes.body.productivity.weeklyProductivity).toHaveLength(7);
    expect(prodRes.body.productivity.summary.completedTasks).toBe(1);

    // Delete task
    const delRes = await agent.delete(`/api/tasks/${taskId}`);
    expect(delRes.status).toBe(200);

    const afterDel = await agent.get(`/api/tasks/${taskId}`);
    expect(afterDel.status).toBe(404);
  });

  it('enforces strict user isolation so users cannot access or modify others tasks or categories', async () => {
    const { agent: alice } = await createAuthenticatedAgent('Alice', 'alice2@taskflow.dev');
    const { agent: bob } = await createAuthenticatedAgent('Bob', 'bob2@taskflow.dev');

    const aliceCat = await alice.post('/api/categories').send({
      name: 'Alice Secret Cat',
      color: '#3B82F6',
    });
    expect(aliceCat.status).toBe(201);

    const aliceTask = await alice.post('/api/tasks').send({
      title: 'Alice Private Task',
      priority: 'URGENT',
      status: 'TODO',
    });
    expect(aliceTask.status).toBe(201);
    const aliceTaskId = aliceTask.body.task.id;
    const aliceCatId = aliceCat.body.category.id;

    // Bob's list & dashboard should not see Alice's task
    const bobList = await bob.get('/api/tasks');
    expect(bobList.status).toBe(200);
    expect(bobList.body.tasks).toHaveLength(0);

    const bobStats = await bob.get('/api/dashboard/stats');
    expect(bobStats.body.stats.totalTasks).toBe(0);

    // Bob cannot read, update, patch status, or delete Alice's task
    const getRes = await bob.get(`/api/tasks/${aliceTaskId}`);
    expect(getRes.status).toBe(403);

    const putRes = await bob
      .put(`/api/tasks/${aliceTaskId}`)
      .send({ title: 'Hacked' });
    expect(putRes.status).toBe(403);

    const patchRes = await bob
      .patch(`/api/tasks/${aliceTaskId}/status`)
      .send({ status: 'COMPLETED' });
    expect(patchRes.status).toBe(403);

    const delRes = await bob.delete(`/api/tasks/${aliceTaskId}`);
    expect(delRes.status).toBe(403);

    // Bob cannot update or delete Alice's category
    const catPut = await bob
      .put(`/api/categories/${aliceCatId}`)
      .send({ name: 'Hacked Cat' });
    expect(catPut.status).toBe(403);

    const catDel = await bob.delete(`/api/categories/${aliceCatId}`);
    expect(catDel.status).toBe(403);
  });
});

