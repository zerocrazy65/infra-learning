---
id: "01-02"
module: "01-local-backend"
moduleTitle: "Local Backend API"
order: 5
title: "PostgreSQL & Prisma Schema Design"
subtitle: "Model User, Task, and Attachment with safe migrations and connection pooling"
estimatedMinutes: 30
difficulty: "beginner"
tools: ["PostgreSQL", "Prisma", "Docker", "SQL Migrations"]
checklist:
  - "Start a local PostgreSQL 16 container for development"
  - "Define User, Task, and Attachment models + enums in prisma/schema.prisma"
  - "Run npx prisma migrate dev --name init_schema and inspect the generated SQL"
  - "Create Prisma singleton client (src/config/prisma.ts) and idempotent seed.ts"
---

## Why This Matters

Your database schema is the foundation of the entire application. Getting foreign keys, cascade deletes, indexes, and migration workflow right early saves painful production data fixes later—and knowing the difference between `prisma migrate dev` and `prisma migrate deploy` (plus why Neon needs both `DATABASE_URL` and `DIRECT_URL`) is a classic backend interview filter.

## Tools & Core Concepts

- **Relational Schema (`User` → `Task` → `Attachment`):**
  - One `User` owns many `Task`s.
  - One `Task` owns many `Attachment`s (multiple images/PDFs per task).
  - `onDelete: Cascade` ensures deleting a task automatically removes its `Attachment` rows (and our service also cleans up S3 objects).
- **`DATABASE_URL` vs `DIRECT_URL`:** In production on Neon, runtime traffic flows through a **PgBouncer connection pooler** (`DATABASE_URL`), while Prisma schema migrations require a **direct unpooled TCP connection** (`DIRECT_URL`). Declaring both in `schema.prisma` right now makes Module 05 cloud cutover effortless.
- **Indexes:** Adding `@@index([userId, status])` makes filtered user task queries fast without full table scans.

## Step-by-Step Build Guide

### 1. Run Local PostgreSQL 16 via Docker

Before we build the full 6-service Compose file in Module 04, spin up PostgreSQL quickly for Module 01 development:

```bash
docker run -d \
  --name task-tracker-pg \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=task_tracker \
  -p 5432:5432 \
  postgres:16-alpine
```

### 2. Author `apps/task-tracker/backend/prisma/schema.prisma`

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

### 3. Generate & Apply Initial Migration

```bash
cd apps/task-tracker/backend
npx prisma migrate dev --name init_schema
npx prisma generate
```

Inspect the SQL file created under `prisma/migrations/<timestamp>_init_schema/migration.sql`—always read generated SQL so you understand what runs against PostgreSQL.

### 4. Create the Prisma Singleton (`src/config/prisma.ts`)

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

### 5. Write an Idempotent Seed Script (`prisma/seed.ts`)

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

main()
  .finally(() => prisma.$disconnect());
```

Run the seed script:

```bash
npx tsx prisma/seed.ts
```

## Verification Checkpoint

Open Prisma Studio or query PostgreSQL directly to confirm tables and seed data exist:

```bash
docker exec -it task-tracker-pg psql -U postgres -d task_tracker -c "\dt"
```

Expected: Lists `"User"`, `"Task"`, `"Attachment"`, and `"_prisma_migrations"`.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Running `prisma migrate dev` in Production:** Never run `migrate dev` on Render/production—it is interactive and can prompt to reset/wipe the database if drift is detected. Production **always** uses `npx prisma migrate deploy`.

> [!TIP]
> **Why store `objectKey` instead of a full public URL in `Attachment`?** Because our bucket is private and we may switch providers (MinIO → R2 → Supabase). Storing the relative key (e.g., `users/<userId>/tasks/<taskId>/<uuid>.pdf`) lets the backend dynamically sign fresh Presigned GET URLs for whichever S3 endpoint is configured in `.env`.

## Interview Deep-Dive

### Q: What is the difference between `prisma migrate dev` and `prisma migrate deploy`?
"`prisma migrate dev` is for local development: it compares `schema.prisma` to the database, generates a new SQL migration file, applies it, and may reset a shadowed dev database if history drifts. `prisma migrate deploy` is non-interactive and safe for CI/CD and production: it only applies committed SQL migration files that have not yet run, without ever resetting data."

### Q: Why does Serverless PostgreSQL (like Neon) need both a pooled `DATABASE_URL` and a direct `DIRECT_URL`?
"PostgreSQL opens an OS process per TCP connection, so bursts of requests can exhaust connection limits. A connection pooler (PgBouncer) multiplexes many app requests over fewer DB connections for normal runtime queries, but transaction-mode poolers don't support session-level DDL advisory locks that Prisma migrations require—hence migrations use `DIRECT_URL`."
