---
id: "01-04"
module: "01-local-backend"
moduleTitle: "สร้าง Local Backend API"
order: 7
title: "Task CRUD API, Pagination และทดสอบด้วย Vitest"
subtitle: "เขียน REST API แบบตรวจสิทธิ์เจ้าของ (กัน IDOR), กรองสถานะ และรัน Supertest"
estimatedMinutes: 35
difficulty: "beginner"
tools: ["Express", "Prisma", "Zod", "Vitest", "Supertest"]
checklist:
  - "เขียน task.service.ts ที่ล็อก userId ทุก query พร้อมกรอง status และแบ่งหน้า pagination"
  - "สร้าง task.controller.ts และ task.routes.ts ที่ป้องกันด้วย requireAuth"
  - "ตั้งค่า vitest.config.ts และเขียนเทสต์ health.test.ts + tasks.test.ts"
  - "รัน npm run typecheck && npm test ให้ผ่านทั้งหมด"
---

## ทำไมเรื่องนี้ถึงสำคัญ

ช่องโหว่ด้านสิทธิ์ที่เจอบ่อยที่สุดใน API จริงคือ **IDOR (Insecure Direct Object Reference)** เช่น ผู้ใช้ A เดา ID งานของผู้ใช้ B แล้วสั่งแก้ไขหรือลบได้ การล็อกเงื่อนไข `{ id: taskId, userId }` ในทุก query และการเขียน Automated Test ด้วย Vitest + Supertest จะช่วยการันตีว่า API ของเราปลอดภัยอยู่เสมอแม้ตอนหลังจะเพิ่ม Redis และ Docker เข้ามา

## เครื่องมือและแนวคิดหลัก

- **ป้องกัน IDOR:** ห้ามดึง/แก้/ลบ Task ด้วย `id` อย่างเดียว ต้องตรวจ `where: { id: taskId, userId: req.user.id }` เสมอ โดย `userId` ต้องมาจาก JWT Cookie ที่ตรวจสอบแล้วเท่านั้น
- **Filtering & Pagination:** `GET /api/tasks?status=TODO&page=1&limit=10` ส่งกลับ `{ items, pagination: { page, limit, total, totalPages } }` พร้อมล็อกเพดาน `limit` ไม่เกิน 50
- **Vitest + Supertest:** ยิง HTTP Request จำลองเข้า Express `app` ตรง ๆ ครอบคลุมตั้งแต่ middleware, Zod validation, cookie ไปจนถึง error handler ภายในไม่กี่มิลลิวินาที

## ขั้นตอนการลงมือสร้าง

### 1. เขียน Task Service (`src/services/task.service.ts`)

`task.service.ts` คือศูนย์รวมคำสั่งอ่าน/สร้าง/แก้/ลบข้อมูล Task ผ่าน Prisma โดยรับ `userId` เป็นพารามิเตอร์ทุกฟังก์ชันเพื่อล็อกสิทธิ์ความเป็นเจ้าของ (กัน IDOR) และแยก Logic การคำนวณหน้า (`skip`, `take`, `totalPages`) ออกจากชั้น HTTP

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

### 2. เขียน Task Controller และ Routes (`src/controllers/task.controller.ts` & `src/routes/task.routes.ts`)

- **`task.controller.ts`** — แกะพารามิเตอร์จาก URL (`req.query.page`, `req.query.limit`, `req.params.id`) พร้อมจำกัดเพดาน `limit` ไม่เกิน 50 แล้วส่งต่อให้ `task.service.ts`
- **`task.routes.ts`** — ประกาศ Schema ตรวจข้อมูลเข้าด้วย Zod และสั่ง `taskRouter.use(requireAuth)` ครั้งเดียวด้านบนเพื่อบังคับว่า **ทุก API ในหมวด Task ต้องล็อกอินก่อนเสมอ**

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

ผูก `app.use('/api/tasks', taskRouter)` ใน `src/app.ts`

### 3. ตั้งค่า Vitest (`vitest.config.ts`) และเขียนไฟล์เทสต์

เราสร้าง 3 ไฟล์เพื่อให้รัน Automated Test ได้ทันทีทั้งในเครื่องและบน GitHub Actions:
- **`vitest.config.ts`** — ตั้งค่าให้ Vitest รันในสภาพแวดล้อม `node` (สำหรับ Backend)
- **`src/__tests__/health.test.ts`** — ใช้ `vi.mock` จำลอง Prisma และ Redis เพื่อทดสอบว่า `/api/health` ตอบ `200` พร้อม `redis: 'degraded'` ได้จริงโดยไม่ต้องเปิด DB จริงตอนรัน Unit Test
- **`src/__tests__/tasks.test.ts`** — ยิงทดสอบผ่าน Supertest เพื่อยืนยันว่าถ้าไม่มี Cookie ระบบจะปฏิเสธด้วย `401` ไม่ให้ข้อมูลหลุด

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

## จุดตรวจสอบก่อนไปต่อ

```bash
cd apps/task-tracker/backend
npm run typecheck && npm test
```

ผลลัพธ์ที่คาดหวัง: Typecheck และ Vitest ผ่านทั้งหมดโดยไม่มี error

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **นามสกุล `.js` ใน import ของ TypeScript (`NodeNext`):** เมื่อใช้ `"type": "module"` คู่กับ `"moduleResolution": "NodeNext"` การ import ไฟล์ภายในต้องลงท้ายด้วย `.js` (เช่น `import { app } from './app.js'`) เพื่อให้ตอนคอมไพล์ไปรันด้วย `node dist/server.js` หาไฟล์เจอถูกต้อง

> [!TIP]
> ในบท `03-01` (S3) และ `03-02` (Redis) เราจะมาเติมจุดเชื่อมต่อเล็ก ๆ อีก 2 จุดใน `task.service.ts` / `task.controller.ts` คือการตามลบไฟล์บน S3 เมื่อลบงาน และการอ่าน/ล้างแคช Redis

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: What is an IDOR vulnerability and how did you prevent it in your Task API? (ช่องโหว่ IDOR คืออะไร และป้องกันใน Task API ยังไง)
"IDOR (Insecure Direct Object Reference) คือช่องโหว่ที่ API ตรวจแค่ว่าผู้ใช้ล็อกอินแล้วหรือยัง แต่ลืมตรวจว่าข้อมูลนั้นเป็นของเขาจริงไหม เราป้องกันโดยดึง `req.user.id` จาก JWT Cookie ที่ผ่านการตรวจสอบลายเซ็นเท่านั้น (ไม่รับจาก body) และใส่ `userId: req.user.id` ในทุก `findFirst`/`findMany` query เสมอ"

### Q: Why enforce a maximum `limit` (e.g. `50`) on paginated endpoints? (ทำไมต้องจำกัดเพดาน `limit` บน Pagination API)
"ถ้าไม่กำหนดเพดาน `limit` ฝั่ง client หรือผู้ไม่หวังดีอาจยิง `?limit=1000000` ทำให้ฐานข้อมูลและ Node.js ต้องโหลดและแปลง JSON ขนาดมหึมาจนเกิด Out-of-Memory (OOM) บนคอนเทนเนอร์ Render ที่มี RAM 512 MB ได้"
