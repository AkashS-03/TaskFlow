import bcrypt from 'bcrypt';
import { PrismaClient, Priority, TaskStatus } from '@prisma/client';

const prisma = new PrismaClient();

function daysFromNow(offsetDays: number, hour = 17): Date {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function main() {
  const demoEmail = 'alex@taskflow.dev';
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });

  if (existing) {
    console.log('Demo user already exists, skipping seed.');
    return;
  }

  const passwordHash = await bcrypt.hash('TaskFlow123!', 12);

  const user = await prisma.user.create({
    data: {
      name: 'Alex Morgan',
      email: demoEmail,
      passwordHash,
    },
  });

  const categoriesData = [
    { name: 'Product', color: '#3B82F6' },
    { name: 'Engineering', color: '#8B5CF6' },
    { name: 'Design', color: '#F59E0B' },
    { name: 'Growth', color: '#10B981' },
  ];

  const categories = await Promise.all(
    categoriesData.map((c) =>
      prisma.category.create({
        data: { userId: user.id, name: c.name, color: c.color },
      }),
    ),
  );

  const catByName = Object.fromEntries(categories.map((c) => [c.name, c]));

  const tagNames = ['q2-roadmap', 'api', 'ui-polish', 'security', 'sprint-14', 'release'];
  const tags = await Promise.all(
    tagNames.map((name) =>
      prisma.tag.create({ data: { userId: user.id, name } }),
    ),
  );
  const tagByName = Object.fromEntries(tags.map((t) => [t.name, t.id]));

  const sampleTasks = [
    {
      title: 'Finalize Q2 architecture review',
      description: 'Review database indexing strategy and real-time event throughput with engineering leads.',
      category: 'Engineering',
      priority: Priority.URGENT,
      status: TaskStatus.IN_PROGRESS,
      startDate: daysFromNow(-2, 9),
      dueDate: daysFromNow(0, 18),
      completedAt: null,
      createdAt: daysFromNow(-4, 10),
      tags: ['q2-roadmap', 'api'],
    },
    {
      title: 'Ship dark-mode analytics dashboard',
      description: 'Verify Recharts responsive containers and accessibility contrast across desktop and mobile.',
      category: 'Design',
      priority: Priority.HIGH,
      status: TaskStatus.TODO,
      startDate: daysFromNow(0, 9),
      dueDate: daysFromNow(0, 20),
      completedAt: null,
      createdAt: daysFromNow(-3, 14),
      tags: ['ui-polish', 'sprint-14'],
    },
    {
      title: 'Audit JWT cookie & CORS policy',
      description: 'Ensure HTTP-only cookies work reliably between Vercel frontend and Render API.',
      category: 'Engineering',
      priority: Priority.HIGH,
      status: TaskStatus.COMPLETED,
      startDate: daysFromNow(-5, 10),
      dueDate: daysFromNow(-1, 17),
      completedAt: daysFromNow(-1, 15),
      createdAt: daysFromNow(-6, 11),
      tags: ['security', 'api'],
    },
    {
      title: 'Prepare customer onboarding checklist',
      description: 'Draft interactive workspace setup tips for newly registered teams.',
      category: 'Product',
      priority: Priority.MEDIUM,
      status: TaskStatus.COMPLETED,
      startDate: daysFromNow(-6, 9),
      dueDate: daysFromNow(-2, 17),
      completedAt: daysFromNow(-2, 16),
      createdAt: daysFromNow(-7, 9),
      tags: ['release'],
    },
    {
      title: 'Update pricing page conversion funnel',
      description: 'Collaborate with growth team on clear enterprise tier comparison.',
      category: 'Growth',
      priority: Priority.LOW,
      status: TaskStatus.TODO,
      startDate: daysFromNow(1, 9),
      dueDate: daysFromNow(4, 17),
      completedAt: null,
      createdAt: daysFromNow(-2, 12),
      tags: ['q2-roadmap'],
    },
    {
      title: 'Fix overdue notification badge count',
      description: 'Ensure overdue counter excludes completed tasks immediately upon toggle.',
      category: 'Engineering',
      priority: Priority.URGENT,
      status: TaskStatus.TODO,
      startDate: daysFromNow(-3, 9),
      dueDate: daysFromNow(-1, 12),
      completedAt: null,
      createdAt: daysFromNow(-4, 16),
      tags: ['sprint-14', 'ui-polish'],
    },
    {
      title: 'Create weekly sprint retrospective notes',
      description: 'Summarize velocity metrics and cycle times from the past 7 days.',
      category: 'Product',
      priority: Priority.MEDIUM,
      status: TaskStatus.COMPLETED,
      startDate: daysFromNow(-3, 10),
      dueDate: daysFromNow(0, 16),
      completedAt: daysFromNow(0, 11),
      createdAt: daysFromNow(-5, 9),
      tags: ['sprint-14'],
    },
    {
      title: 'Design Kanban card micro-interactions',
      description: 'Refine drag-and-drop hover states and priority badges.',
      category: 'Design',
      priority: Priority.MEDIUM,
      status: TaskStatus.IN_PROGRESS,
      startDate: daysFromNow(0, 10),
      dueDate: daysFromNow(2, 17),
      completedAt: null,
      createdAt: daysFromNow(-1, 13),
      tags: ['ui-polish'],
    },
  ];

  for (const t of sampleTasks) {
    const cat = catByName[t.category];
    await prisma.task.create({
      data: {
        userId: user.id,
        title: t.title,
        description: t.description,
        category: cat.name,
        categoryId: cat.id,
        priority: t.priority,
        status: t.status,
        startDate: t.startDate,
        dueDate: t.dueDate,
        completedAt: t.completedAt,
        createdAt: t.createdAt,
        tags: {
          create: t.tags.map((name) => ({ tagId: tagByName[name] })),
        },
      },
    });
  }

  console.log(`Seeded demo account: ${demoEmail} / TaskFlow123!`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

