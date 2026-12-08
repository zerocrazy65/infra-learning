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
- **`DATABASE_URL` กับ `DIRECT_URL`:** บน Neon ทราฟฟิกปกติจะวิ่งผ่าน **PgBouncer Connection Pooler** (`DATABASE_URL`) แต่คำสั่ง Prisma Migration ต้องใช้การเชื่อมต่อตรงแบบไม่ผ่าน Pooler (`DIRECT_URL`) การประกาศไว้ทั้งคู่ใน `schema.prisma` ตั้งแต่ตอนนี้ทำให้ตอนขึ้นคลาวด์ในโมดูล 05 ลื่นไหลทันที
- **Indexes:** การใส่ `@@index([userId, status])` ช่วยให้การกรองรายการงานของผู้ใช้เร็วขึ้นมากโดยไม่ต้องสแกนทั้งตาราง

## ขั้นตอนการลงมือสร้าง

### 1. รัน PostgreSQL 16 ชั่วคราวด้วย Docker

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

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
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

### 3. สร้างและรัน Migration แรก

```bash
cd apps/task-tracker/backend
npx prisma migrate dev --name init_schema
npx prisma generate
```

ลองเปิดอ่านไฟล์ `prisma/migrations/<timestamp>_init_schema/migration.sql` ทุกครั้งเพื่อให้เห็นคำสั่ง SQL จริงที่ Prisma รันลง PostgreSQL

### 4. สร้าง Prisma Singleton (`src/config/prisma.ts`)

```ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
```

### 5. สร้างสคริปต์ข้อมูลตัวอย่าง (`prisma/seed.ts`)

```ts
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
