---
id: "01-01"
module: "01-local-backend"
moduleTitle: "Local Backend API"
order: 4
title: "Express + TypeScript Foundation & Security Hardening"
subtitle: "Fail-fast Zod env validation, helmet, rate limiting, Pino logs, and /api/health"
estimatedMinutes: 35
difficulty: "beginner"
tools: ["Node.js", "Express", "TypeScript", "Zod", "Helmet", "Pino", "express-rate-limit"]
checklist:
  - "Initialize apps/task-tracker/backend/package.json and tsconfig.json"
  - "Implement fail-fast Zod environment validation in src/config/env.ts"
  - "Configure Express app.ts with helmet, CORS (credentials: true), cookie-parser, rate limiting, and pino-http"
  - "Implement GET /api/health returning DB and Redis readiness status"
---

## Why This Matters

A production API should **refuse to boot** if a critical secret like `DATABASE_URL` or `JWT_SECRET` is missing—failing fast at startup rather than crashing randomly on the first user request 20 minutes after deployment. Separating `app.ts` (Express configuration) from `server.ts` (listening on a TCP port) also makes your entire API directly testable with Supertest without binding a network port.

## Tools & Core Concepts

- **Express 5 / 4 + TypeScript (`tsx`):** Lightweight HTTP framework with strict compile-time typing; `tsx watch` runs TS cleanly during dev and `tsc` compiles to `dist/` for Docker production.
- **Zod (`env.ts` & `validate.middleware.ts`):** Runtime schema validation that also infers TypeScript types automatically.
- **`helmet`:** Sets protective HTTP headers (`X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, etc.) in one middleware call.
- **`express-rate-limit`:** Throttles abusive bursts (e.g., 100 req/15 min globally, 15 req/15 min on `/api/auth/*` to stop brute-force logins).
- **`pino` + `pino-http`:** Fast JSON structured logging—dramatically easier to filter on Render's log viewer than unstructured `console.log`.
- **`cookie-parser`:** Parses incoming `Cookie` headers into `req.cookies` for `HttpOnly` JWT authentication.

## Step-by-Step Build Guide

### 1. Initialize Backend Dependencies

Inside `apps/task-tracker/backend/`, populate `package.json`:

```json
{
  "name": "task-tracker-backend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  }
}
```

Install core runtime and dev packages:

```bash
cd apps/task-tracker/backend
npm install express cors cookie-parser helmet express-rate-limit zod pino pino-http bcryptjs jsonwebtoken @prisma/client ioredis @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
npm install -D typescript tsx @types/node @types/express @types/cors @types/cookie-parser @types/bcryptjs @types/jsonwebtoken prisma vitest supertest @types/supertest
```

### 2. Configure Strict `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src"],
  "exclude": ["src/__tests__"]
}
```

### 3. Fail-Fast Env Validation (`src/config/env.ts`)

```ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_NAME: z.string().default('task_tracker_token'),
  COOKIE_DOMAIN: z.string().optional().default(''),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  REDIS_URL: z.string().optional().default(''),
  S3_REGION: z.string().default('auto'),
  S3_ENDPOINT: z.string().url(),
  S3_PUBLIC_ENDPOINT: z.string().url().optional(),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_FORCE_PATH_STYLE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
```

### 4. Request Validation & Global Error Middleware

`src/middleware/validate.middleware.ts`:

```ts
import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: result.error.flatten().fieldErrors,
      });
      return;
    }
    req.body = result.data;
    next();
  };
}
```

`src/middleware/error.middleware.ts`:

```ts
import type { NextFunction, Request, Response } from 'express';

export class HttpError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
  }
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}
```

### 5. Health Check Route (`src/routes/health.routes.ts`)

```ts
import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { pingRedis } from '../config/redis.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const redisOk = await pingRedis();
    res.status(200).json({
      status: 'ok',
      db: 'ok',
      redis: redisOk ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'error',
      db: 'down',
      redis: 'unknown',
    });
  }
});
```

### 6. Wire `src/app.ts` and `src/server.ts`

```ts
// src/app.ts
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { healthRouter } from './routes/health.routes.js';
import { errorMiddleware } from './middleware/error.middleware.js';

export const app = express();

// Trust first reverse proxy (Nginx locally, Render edge in production)
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(pinoHttp({ level: env.NODE_ENV === 'test' ? 'silent' : 'info' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

app.use('/api/health', healthRouter);
app.use(errorMiddleware);
```

```ts
// src/server.ts
import 'dotenv/config';
import { app } from './app.js';
import { env } from './config/env.js';

const server = app.listen(env.PORT, () => {
  console.log(`API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
```

## Verification Checkpoint

Start the server (`npm run dev` once Postgres is running in Chapter `01-02`) and test `/api/health`:

```bash
curl -i http://localhost:4000/api/health
```

Expected: `HTTP/1.1 200 OK` with JSON `{"status":"ok","db":"ok","redis":"degraded",...}` and `Helmet` security headers (`x-content-type-options: nosniff`).

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Forgetting `app.set('trust proxy', 1)`:** Behind Nginx or Render's load balancer, Express sees the proxy's internal IP instead of the client's real IP. Without `trust proxy`, `express-rate-limit` can accidentally rate-limit *every* user together under one IP, and `Secure` cookies may not recognize HTTPS termination.

> [!WARNING]
> **Using `CORS_ORIGIN=*` with `credentials: true`:** Browsers strictly forbid wildcard `*` CORS origins when sending `HttpOnly` cookies. Always specify explicit origin URLs (`http://localhost:5173` locally, `https://tasks.katapat.dev` in production).

## Interview Deep-Dive

### Q: Why separate `app.ts` from `server.ts` and handle `SIGTERM`?
"Separating `app.ts` lets integration tests import the Express app directly via Supertest without opening real ports or causing port conflicts. Handling `SIGTERM` enables **graceful shutdown** when Docker or Render restarts a container—finishing in-flight HTTP requests before exiting instead of abruptly dropping client connections."

### Q: Why should `/api/health` return `200` when Redis is down (`degraded`) but `503` when PostgreSQL is down?
"PostgreSQL is a hard dependency—without it, auth and task CRUD cannot function, so the orchestrator must mark the container unhealthy (`503`). Redis is an optional cache layer; if Redis goes down, our app falls back to PostgreSQL cleanly, so reporting `200` with `redis: 'degraded'` prevents unnecessary container restart loops."
