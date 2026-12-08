---
id: "01-04"
module: "01-local-backend"
moduleTitle: "Local Backend API"
order: 7
title: "Task CRUD API, Pagination & Vitest Integration Tests"
subtitle: "Owner-scoped REST endpoints, status filters, and automated Supertest suites"
estimatedMinutes: 35
difficulty: "beginner"
tools: ["Express", "Prisma", "Zod", "Vitest", "Supertest"]
checklist:
  - "Implement task.service.ts with user-scoped CRUD, status filtering, and pagination"
  - "Implement task.controller.ts and task.routes.ts protected by requireAuth"
  - "Configure vitest.config.ts and write health.test.ts + tasks.test.ts"
  - "Run npm test and watch all backend tests pass"
---

## Why This Matters

Authorization bugs—such as User A reading or deleting User B's task by guessing a task ID (IDOR: Insecure Direct Object Reference)—are among the most common vulnerabilities in real APIs. Scoping **every** query by `{ id: taskId, userId }` and verifying CRUD behavior automatically with Vitest + Supertest guarantees your API stays safe as you later add Redis caching and Docker containers.

## Tools & Core Concepts

- **IDOR Prevention:** Never fetch a task by `id` alone when mutating or viewing—always enforce `where: { id: taskId, userId }` so users can only access their own records.
- **Filtering & Pagination:** `GET /api/tasks?status=TODO&page=1&limit=10` returns `{ items, pagination: { page, limit, total, totalPages } }` instead of dumping unbounded rows.
- **Vitest + Supertest:** Sends real HTTP requests directly against `app` (including middleware, Zod validation, cookies, and error handling) in milliseconds.

## Step-by-Step Build Guide

### 1. Task Service (`src/services/task.service.ts`)

```ts
import type { TaskPriority, TaskStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { HttpError } from '../middleware/error.middleware.js';

export interface ListTasksInput {
  userId: string;
  status?: TaskStatus;
  page: number;
  limit: number;
}

export async function listTasks({ userId, status, page, limit }: ListTasksInput) {
  const where = { userId, ...(status ? { status } : {}) };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.task.findMany({
      where,
      include: { attachments: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.task.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createTask(
  userId: string,
  data: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    dueDate?: string | null;
  }
) {
  return prisma.task.create({
    data: {
      title: data.title,
      description: data.description,
      status: data.status ?? 'TODO',
      priority: data.priority ?? 'MEDIUM',
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      userId,
    },
    include: { attachments: true },
  });
}

export async function updateTask(
  userId: string,
  taskId: string,
  data: Partial<{
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
  }>
) {
  const existing = await prisma.task.findFirst({ where: { id: taskId, userId } });
  if (!existing) throw new HttpError(404, 'Task not found');

  return prisma.task.update({
    where: { id: taskId },
    data: {
      ...data,
      dueDate:
        data.dueDate === undefined
          ? existing.dueDate
          : data.dueDate
            ? new Date(data.dueDate)
            : null,
    },
    include: { attachments: true },
  });
}

export async function deleteTask(userId: string, taskId: string) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, userId },
    include: { attachments: true },
  });
  if (!existing) throw new HttpError(404, 'Task not found');

  await prisma.task.delete({ where: { id: taskId } });
  return existing;
}
```

### 2. Task Controller & Routes (`src/controllers/task.controller.ts` & `src/routes/task.routes.ts`)

```ts
// src/controllers/task.controller.ts
import type { Response } from 'express';
import type { TaskStatus } from '@prisma/client';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from '../services/task.service.js';

export async function getTasks(req: AuthenticatedRequest, res: Response) {
  const status = req.query.status as TaskStatus | undefined;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const data = await listTasks({ userId: req.user!.id, status, page, limit });
  res.status(200).json(data);
}

export async function postTask(req: AuthenticatedRequest, res: Response) {
  const task = await createTask(req.user!.id, req.body);
  res.status(201).json({ task });
}

export async function patchTask(req: AuthenticatedRequest, res: Response) {
  const task = await updateTask(req.user!.id, req.params.id, req.body);
  res.status(200).json({ task });
}

export async function removeTask(req: AuthenticatedRequest, res: Response) {
  await deleteTask(req.user!.id, req.params.id);
  res.status(204).send();
}
```

```ts
// src/routes/task.routes.ts
import { Router } from 'express';
import { z } from 'zod';
import {
  getTasks,
  patchTask,
  postTask,
  removeTask,
} from '../controllers/task.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

const createTaskSchema = z.object({
  title: z.string().min(1).max(160),
  description: z.string().max(2000).optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

const updateTaskSchema = createTaskSchema.partial();

export const taskRouter = Router();
taskRouter.use(requireAuth);

taskRouter.get('/', getTasks);
taskRouter.post('/', validateBody(createTaskSchema), postTask);
taskRouter.patch('/:id', validateBody(updateTaskSchema), patchTask);
taskRouter.delete('/:id', removeTask);
```

Mount `app.use('/api/tasks', taskRouter)` in `src/app.ts`.

### 3. Configure Vitest (`vitest.config.ts`) & Write Tests

```ts
// apps/task-tracker/backend/vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
  },
});
```

```ts
// src/__tests__/health.test.ts
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/prisma.js', () => ({
  prisma: { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) },
}));
vi.mock('../config/redis.js', () => ({
  pingRedis: vi.fn().mockResolvedValue(false),
}));

import { app } from '../app.js';

describe('GET /api/health', () => {
  it('returns 200 ok with degraded redis when DB is healthy', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('ok');
    expect(res.body.redis).toBe('degraded');
  });
});
```

```ts
// src/__tests__/tasks.test.ts
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../app.js';

describe('Task routes auth guard', () => {
  it('rejects unauthenticated GET /api/tasks with 401', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });
});
```

## Verification Checkpoint

Run the backend test suite and TypeScript typecheck:

```bash
cd apps/task-tracker/backend
npm run typecheck && npm test
```

Expected: Both commands exit `0` with all Vitest specs passing.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **ESM `.js` extensions in TypeScript (`NodeNext`):** With `"type": "module"` and `"moduleResolution": "NodeNext"`, relative imports inside `.ts` files must end in `.js` (e.g., `import { app } from './app.js'`). TypeScript resolves them to `.ts` at compile time and emits valid ESM paths for `node dist/server.js`.

> [!TIP]
> In Chapter `03-01` (S3) and Chapter `03-02` (Redis), you will hook two small calls into `task.service.ts`: deleting orphaned S3 objects when a task is deleted, and reading/invalidating the Redis cache on `listTasks` / mutations.

## Interview Deep-Dive

### Q: What is an IDOR vulnerability and how did you prevent it in your Task API?
"IDOR (Insecure Direct Object Reference) happens when an API checks authentication (`is the user logged in?`) but forgets ownership authorization (`does this task belong to this user?`). We prevent it by extracting `req.user.id` strictly from the verified JWT cookie—never from the request body—and including `userId: req.user.id` in every `findFirst` / `findMany` query."

### Q: Why cap `limit` (e.g. `Math.min(50, limit)`) on paginated list endpoints?
"Without an upper bound on `limit`, a malicious or buggy client can request `?limit=1000000`, causing a giant database query and JSON serialization spike that can OOM-crash a 512 MB Render container."
