# TaskFlow — Full-Stack Task Management Application

TaskFlow is a production-ready full-stack productivity and task management SaaS application built with React, TypeScript, Tailwind CSS, Express, Prisma ORM, PostgreSQL, and Socket.IO.

## Architecture Overview

- **Frontend (`frontend/`)**: React 19 + Vite + TypeScript + Tailwind CSS (dark-first navy/blue/violet theme with light mode toggle). Uses TanStack Query for server state caching, Axios with HTTP-only cookies, React Hook Form + Zod for client validation, Recharts for analytics, and Socket.IO Client for real-time updates.
- **Backend (`backend/`)**: Node.js + Express + TypeScript REST API using Prisma ORM with PostgreSQL. Includes bcrypt password hashing, JWT authentication stored in HTTP-only cookies, Zod request validation, rate-limiting on authentication routes, centralized error handling, and user-scoped Socket.IO rooms.
- **Database (`backend/prisma/schema.prisma`)**: Relational PostgreSQL schema (`User`, `Task`, `Category`, `Tag`, `TaskTag`) with foreign keys, composite indexes, unique constraints, and cascade deletes.

## Folder Structure

```text
TaskManagement/
├── docker-compose.yml            # Local PostgreSQL 16 container
├── render.yaml                   # Render backend deployment blueprint
├── package.json                  # Workspace helper scripts
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma         # Relational database models
│   │   └── seed.ts               # Demo account & sample tasks seed script
│   ├── src/
│   │   ├── config/               # Environment & Prisma client setup
│   │   ├── controllers/          # HTTP request/response handlers
│   │   ├── middleware/           # Auth guard, Zod validation, error handler
│   │   ├── routes/               # Express route definitions
│   │   ├── services/             # Business logic, analytics, Socket.IO
│   │   ├── validators/           # Zod schemas
│   │   ├── app.ts                # Express app configuration
│   │   └── server.ts             # HTTP + Socket.IO server entry
│   └── tests/                    # Supertest + Vitest API & isolation tests
└── frontend/
    ├── vercel.json               # SPA routing rewrites for Vercel
    └── src/
        ├── components/           # Layout, task cards, modals, badges, states
        ├── context/              # AuthContext, ThemeContext, SocketContext
        ├── hooks/                # TanStack Query hooks
        ├── lib/                  # Axios client & date/UI utilities
        ├── pages/                # Dashboard, Tasks, Kanban, Calendar, Analytics, Categories, Settings
        ├── services/             # REST API client wrappers
        ├── test/                 # Vitest + React Testing Library component tests
        └── types/                # Shared frontend TypeScript definitions
```

## Local Setup & Execution

### 1. Environment Variables

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://taskflow:taskflow_dev_password@localhost:5432/taskflow?schema=public"
JWT_SECRET="replace-with-a-long-random-secret-min-32-chars"
JWT_EXPIRES_IN="7d"
COOKIE_NAME="taskflow_token"
CLIENT_URL="http://localhost:5173"
```

Create `frontend/.env` from `frontend/.env.example` (optional for local dev since Vite proxies `/api` and `/socket.io` to `http://localhost:5000`):

```env
VITE_API_URL=
VITE_SOCKET_URL=
```

### 2. Database Setup (PostgreSQL or Neon)

Option A — **Local Docker PostgreSQL**:
```bash
docker compose up -d
```

Option B — **Neon PostgreSQL**:
Create a free database at [neon.tech](https://neon.tech) and set `DATABASE_URL` in `backend/.env` to your Neon connection string (`?sslmode=require`).

Then run Prisma migrations and optional demo seed:
```bash
npm --prefix backend install
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:migrate -- --name init
npm --prefix backend run prisma:seed
```
Demo credentials created by the seed script: `alex@taskflow.dev` / `TaskFlow123!`.

### 3. Run Development Servers

```bash
# Terminal 1: Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2: Frontend Vite Dev Server (http://localhost:5173)
npm run dev:frontend
```

### 4. Run Tests & Production Builds

```bash
# Backend API tests (requires DATABASE_URL pointing to a PostgreSQL database)
npm run test:backend

# Frontend component & flow tests
npm run test:frontend

# Production builds
npm run build
```

## API Endpoints

- `GET /api/health` — Service & database health check
- `POST /api/auth/register` — Register user & issue HTTP-only cookie
- `POST /api/auth/login` — Authenticate user & issue HTTP-only cookie
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/me` — Fetch authenticated profile
- `PUT /api/auth/me` — Update profile name, email, or password
- `GET /api/tasks` — List tasks (filters: `view`, `search`, `status`, `priority`, `category`, `sortBy`, `sortOrder`, `from`, `to`, `page`, `limit`)
- `GET /api/tasks/:id` — Fetch single task (user-scoped)
- `POST /api/tasks` — Create task with optional tags & category
- `PUT /api/tasks/:id` — Update task
- `PATCH /api/tasks/:id/status` — Update task status (`TODO` | `IN_PROGRESS` | `COMPLETED`)
- `DELETE /api/tasks/:id` — Delete task
- `GET /api/dashboard/stats` — Real-time task counts, completion %, recent tasks, upcoming deadlines
- `GET /api/dashboard/productivity` — Weekly, monthly, completion trends, priority/status/category distributions
- `GET /api/categories` | `POST /api/categories` | `PUT /api/categories/:id` | `DELETE /api/categories/:id` — Category management

## Deployment Guide

### Database (Neon PostgreSQL)
1. Provision a Neon project and copy the pooled or direct PostgreSQL `DATABASE_URL`.
2. Run `npx prisma migrate deploy` from `backend/` against that `DATABASE_URL`.

### Backend (Render)
1. Connect your repository to Render using `render.yaml` (root directory `backend`).
2. Set `DATABASE_URL`, `JWT_SECRET`, and `CLIENT_URL` (your Vercel domain, e.g. `https://taskflow.vercel.app`).
3. Render automatically runs `npm install && npm run prisma:generate && npm run build`, applies `prisma migrate deploy`, and starts `dist/server.js`.

### Frontend (Vercel)
1. Import the repository in Vercel with Root Directory set to `frontend`.
2. Set `VITE_API_URL` and `VITE_SOCKET_URL` to your Render backend URL (e.g. `https://taskflow-api.onrender.com`).
3. `frontend/vercel.json` ensures React Router client-side routes resolve cleanly.

