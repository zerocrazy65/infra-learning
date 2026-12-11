---
id: "01-02"
module: "01-local-backend"
moduleTitle: "สร้าง Local Backend API"
order: 5
title: "ออกแบบฐานข้อมูล PostgreSQL และ Prisma Migrations"
subtitle: "สร้างโมเดล User, Task, Attachment พร้อม Migration ที่ปลอดภัยและรองรับ Neon Pooler"
estimatedMinutes: 30
difficulty: "beginner"
tools: ["PostgreSQL", "Prisma", "Docker", "SQL Migrations"]
checklist:
  - "รันคอนเทนเนอร์ PostgreSQL 16 ในเครื่องสำหรับการพัฒนา"
  - "ออกแบบโมเดล User, Task, Attachment และ Enum ใน prisma/schema.prisma"
  - "รัน npx prisma migrate dev --name init_schema และเปิดอ่านไฟล์ SQL ที่สร้างขึ้น"
  - "สร้าง Prisma singleton client (src/config/prisma.ts) และไฟล์ seed.ts"
---

## ทำไมเรื่องนี้ถึงสำคัญ

Database Schema คือกระดูกสันหลังของระบบ การวาง Foreign Key, Cascade Delete, Index และลำดับ Migration ให้ถูกต้องตั้งแต่ต้นช่วยลดความเสี่ยงข้อมูลพังบน Production และความเข้าใจเรื่อง `prisma migrate dev` ต่างจาก `prisma migrate deploy` รวมถึงเหตุผลที่ Neon ต้องใช้ทั้ง `DATABASE_URL` และ `DIRECT_URL` เป็นคำถามสัมภาษณ์ Backend ที่เจอบ่อยมาก

## เครื่องมือและแนวคิดหลัก

- **ความสัมพันธ์ของข้อมูล (`User` → `Task` → `Attachment`):**
  - `User` 1 คนมีได้หลาย `Task`
  - `Task` 1 งานแนบได้หลาย `Attachment` (ทั้งรูปและ PDF)
  - `onDelete: Cascade` ทำให้เมื่อลบ Task แถวใน `Attachment` จะถูกลบตามอัตโนมัติ (โดย Service ของเราจะตามลบไฟล์บน S3 ด้วย)
- **`DATABASE_URL` กับ `DIRECT_URL` (Prisma 7):** บน Neon ทราฟฟิกปกติจะวิ่งผ่าน **PgBouncer Connection Pooler** (`DATABASE_URL` ที่ส่งเข้า `@prisma/adapter-pg` ใน `src/config/prisma.ts`) แต่คำสั่ง Prisma Migration ต้องใช้การเชื่อมต่อตรงแบบไม่ผ่าน Pooler (`DIRECT_URL` ที่กำหนดใน `prisma.config.ts`) การแยกไว้ตั้งแต่ตอนนี้ทำให้ตอนขึ้นคลาวด์ในโมดูล 05 ลื่นไหลทันที
- **Indexes:** การใส่ `@@index([userId, status])` ช่วยให้การกรองรายการงานของผู้ใช้เร็วขึ้นมากโดยไม่ต้องสแกนทั้งตาราง

## ขั้นตอนการลงมือสร้าง

### 1. รัน PostgreSQL 16 ชั่วคราวด้วย Docker

ก่อนจะไปรวมทุกอย่างใน Docker Compose (โมดูล 04) เราเปิดคอนเทนเนอร์ PostgreSQL เดี่ยว ๆ ขึ้นมาใช้งานก่อน จะได้ไม่ต้องลง PostgreSQL ทับเครื่องหลักและลบทิ้งสร้างใหม่ได้ง่าย

```bash
docker run -d \
  --name task-tracker-pg \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=task_tracker \
  -p 5432:5432 \
  postgres:16-alpine
```

### 2. เขียน `apps/task-tracker/backend/prisma/schema.prisma`

`schema.prisma` คือ **พิมพ์เขียวโครงสร้างฐานข้อมูล** ที่ประกาศตาราง (`model`), ตัวเลือกคงที่ (`enum`), ความสัมพันธ์ (`@relation`) และ `@@index` ทั้งหมดของระบบ เพื่อให้ Prisma นำไปสร้างตารางจริงใน PostgreSQL และสร้าง TypeScript Type ให้อัตโนมัติ

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  DONE
}

enum TaskPriority {
  LOW
  MEDIUM
  HIGH
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  name         String
  tasks        Task[]
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model Task {
  id          String       @id @default(cuid())
  title       String
  description String?
  status      TaskStatus   @default(TODO)
  priority    TaskPriority @default(MEDIUM)
  dueDate     DateTime?
  userId      String
  user        User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  attachments Attachment[]
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  @@index([userId, status])
  @@index([userId, createdAt])
}

model Attachment {
  id        String   @id @default(cuid())
  taskId    String
  task      Task     @relation(fields: [taskId], references: [id], onDelete: Cascade)
  fileName  String
  mimeType  String
  sizeBytes Int
  objectKey String   @unique
  createdAt DateTime @default(now())

  @@index([taskId])
}
```

### 3. สร้าง `apps/task-tracker/backend/prisma.config.ts` (สำหรับ Prisma 7)

ใน Prisma 7 การระบุ URL สำหรับคำสั่ง Migrate ย้ายมาอยู่ที่ `prisma.config.ts` แทน `schema.prisma`:

```ts
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
```

> [!TIP]
> การใช้ `process.env.DIRECT_URL ?? process.env.DATABASE_URL` แทน `env('DIRECT_URL')` ช่วยให้คำสั่ง `npx prisma generate` ตอน build Docker Image ทำงานผ่านได้แม้ยังไม่ได้ส่งค่า `.env` เข้าไปในขั้น build

### 4. สร้างและรัน Migration แรก

ขั้นตอนนี้ทำ 2 อย่างคู่กัน: `prisma migrate dev` จะเทียบ `schema.prisma` แล้วสร้างไฟล์ SQL ไปสร้างตารางจริงในฐานข้อมูล ส่วน `prisma generate` จะสร้างโค้ด `@prisma/client` เพื่อให้ TypeScript รู้จักตาราง `prisma.user`, `prisma.task` และ `prisma.attachment`

```bash
cd apps/task-tracker/backend
cp ../.env.example .env
npx prisma migrate dev --name init_schema
npx prisma generate
```

ลองเปิดอ่านไฟล์ `prisma/migrations/<timestamp>_init_schema/migration.sql` ทุกครั้งเพื่อให้เห็นคำสั่ง SQL จริงที่ Prisma รันลง PostgreSQL

### 5. สร้าง Prisma Singleton ด้วย Driver Adapter (`src/config/prisma.ts`)

`src/config/prisma.ts` คือ **ตัวเชื่อมต่อฐานข้อมูลกลางตัวเดียวของทั้งแอป (Singleton)** เหตุผลที่เราเก็บ `prisma` ไว้ใน `globalThis` ตอนพัฒนาคือเวลา `tsx watch` รีโหลดโค้ดบ่อย ๆ จะได้ไม่เผลอสร้าง `PrismaClient` ใหม่ซ้ำ ๆ จน Connection Pool ของ PostgreSQL เต็ม

```ts
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
```

### 6. สร้างสคริปต์ข้อมูลตัวอย่าง (`prisma/seed.ts`)

`seed.ts` คือสคริปต์เติมข้อมูลจำลอง (บัญชี `demo@katapat.dev` + งานตัวอย่าง 2 รายการ) เอาไว้ให้เราทดสอบ Login และ API ได้ทันทีโดยไม่ต้องมานั่งสมัครสมาชิกและสร้างข้อมูลเองทุกรอบที่รีเซ็ตฐานข้อมูล

```ts
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/config/prisma.js';

async function main() {
  const passwordHash = await bcrypt.hash('DemoPass123!', 10);
  const user = await prisma.user.upsert({
    where: { email: 'demo@katapat.dev' },
    update: {},
    create: {
      email: 'demo@katapat.dev',
      name: 'Demo Developer',
      passwordHash,
    },
  });

  await prisma.task.createMany({
    data: [
      {
        title: 'Write multi-stage Dockerfile',
        description: 'Build backend as non-root node user',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        userId: user.id,
      },
      {
        title: 'Configure Cloudflare R2 CORS policy',
        status: 'TODO',
        priority: 'MEDIUM',
        userId: user.id,
      },
    ],
    skipDuplicates: true,
  });
}

main().finally(() => prisma.$disconnect());
```

รัน seed ด้วย `npx tsx prisma/seed.ts`

## จุดตรวจสอบก่อนไปต่อ

เช็กตารางจริงในคอนเทนเนอร์ PostgreSQL:

```bash
docker exec -it task-tracker-pg psql -U postgres -d task_tracker -c "\dt"
```

ผลลัพธ์ที่คาดหวัง: แสดงตาราง `"User"`, `"Task"`, `"Attachment"` และ `"_prisma_migrations"`

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ห้ามรัน `prisma migrate dev` บน Production:** คำสั่งนี้เป็นโหมดโต้ตอบและอาจสั่ง reset ล้างฐานข้อมูลได้หาก schema drift บน Production ต้องใช้ `npx prisma migrate deploy` เท่านั้น

> [!TIP]
> **ทำไมเก็บ `objectKey` แทน URL เต็มในตาราง `Attachment`?** เพราะ Bucket ของเราเป็น Private และสามารถสลับผู้ให้บริการ (MinIO → R2 → Supabase) ได้ การเก็บแค่ key (`users/<userId>/tasks/<taskId>/<uuid>.pdf`) ทำให้ Backend ออก Presigned GET URL ใหม่ได้เสมอตาม Endpoint ใน `.env`

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: What is the difference between `prisma migrate dev` and `prisma migrate deploy`? (`migrate dev` ต่างจาก `migrate deploy` ยังไง)
"`prisma migrate dev` ใช้เฉพาะตอนพัฒนาในเครื่องเพื่อสร้างไฟล์ SQL migration ใหม่และอาจ reset ฐานข้อมูลจำลองหากประวัติไม่ตรงกัน ส่วน `prisma migrate deploy` ใช้ใน CI/CD และ Production เพราะทำงานแบบ non-interactive รันเฉพาะไฟล์ migration ที่ commit ไว้แล้วโดยไม่แตะหรือล้างข้อมูลจริง"

### Q: Why does Serverless PostgreSQL (like Neon) require both `DATABASE_URL` and `DIRECT_URL`? (ทำไม Neon ต้องใช้ทั้ง Pooled URL และ Direct URL)
"PostgreSQL สร้าง OS process แยกต่อ 1 TCP connection หาก Request พุ่งพร้อมกันอาจชนเพดาน Connection limit จึงต้องใช้ PgBouncer (`DATABASE_URL`) รวมการเชื่อมต่อสำหรับ query ปกติ แต่ Transaction Pooler ไม่รองรับ session-level advisory lock ที่ Prisma ใช้ตอนรัน Migration จึงต้องแยก `DIRECT_URL` สำหรับ DDL migration"
