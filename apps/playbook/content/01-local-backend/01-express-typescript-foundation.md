---
id: "01-01"
module: "01-local-backend"
moduleTitle: "สร้าง Local Backend API"
order: 4
title: "วางฐาน Express + TypeScript และ Security Hardening"
subtitle: "ตรวจ .env แบบ fail-fast ด้วย Zod, helmet, rate limit, Pino logs และ /api/health"
estimatedMinutes: 35
difficulty: "beginner"
tools: ["Node.js", "Express", "TypeScript", "Zod", "Helmet", "Pino", "express-rate-limit"]
checklist:
  - "ตั้งค่า apps/task-tracker/backend/package.json และ tsconfig.json"
  - "เขียน Zod ตรวจ environment variables แบบ fail-fast ใน src/config/env.ts"
  - "ตั้งค่า Express ใน app.ts พร้อม helmet, CORS (credentials: true), cookie-parser, rate limit และ pino-http"
  - "สร้าง GET /api/health ที่ตรวจสอบทั้งฐานข้อมูล (DB) และ Redis"
---

## ทำไมเรื่องนี้ถึงสำคัญ

API ระดับ Production ควร **ปฏิเสธการสตาร์ตทันที (Fail Fast)** หากลืมตั้งค่าสำคัญอย่าง `DATABASE_URL` หรือ `JWT_SECRET` แทนที่จะปล่อยให้แอปเปิดติดแล้วค่อยไปพังกลางอากาศตอนมีผู้ใช้กดเข้ามา นอกจากนี้ การแยกไฟล์ `app.ts` (ตั้งค่า Express) ออกจาก `server.ts` (สั่ง `app.listen`) ทำให้เรานำ `app` ไปรัน Integration Test ด้วย Supertest ได้ทันทีโดยไม่ต้องเปิดพอร์ตจริง

## เครื่องมือและแนวคิดหลัก

- **Express + TypeScript (`tsx`):** รัน TS ตรง ๆ ตอนพัฒนาด้วย `tsx watch` และคอมไพล์เป็น JS ใน `dist/` ด้วย `tsc` สำหรับรันใน Docker
- **Zod (`env.ts` และ `validate.middleware.ts`):** ตรวจสอบโครงสร้างข้อมูลตอนรันไทม์พร้อมสร้าง Type ของ TypeScript ให้อัตโนมัติ
- **`helmet`:** เติม HTTP Security Headers พื้นฐาน (`X-Content-Type-Options`, `X-Frame-Options` ฯลฯ) ให้ครบในบรรทัดเดียว
- **`express-rate-limit`:** จำกัดจำนวนคำขอต่อ IP (เช่น 200 ครั้ง/15 นาที ภาพรวม และจำกัดเข้มกว่านั้นบน `/api/auth/*` เพื่อกัน brute-force)
- **`pino` + `pino-http`:** เขียน Log เป็น JSON โครงสร้างชัดเจน ค้นหาและกรองบน Render Log Viewer ได้ง่ายกว่า `console.log`
- **`cookie-parser`:** แปลง `Cookie` header ให้เรียกใช้ผ่าน `req.cookies` สำหรับ `HttpOnly` JWT Cookie

## ขั้นตอนการลงมือสร้าง

### 1. ตั้งค่า `apps/task-tracker/backend/package.json` และติดตั้งแพ็กเกจ

`package.json` คือไฟล์ทะเบียนโปรเจกต์ของฝั่ง Backend ที่เก็บรายชื่อไลบรารีและคำสั่งลัด (`scripts`) เช่น `dev` (รันตอนพัฒนาแบบรีโหลดอัตโนมัติ), `build` (แปลง TS เป็น JS), `typecheck` และ `test` โดยเราตั้ง `"type": "module"` เพื่อใช้มาตรฐาน `import/export` (ESM) แบบสมัยใหม่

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

ติดตั้งแพ็กเกจทั้งหมด (หมายเหตุ: แนะนำให้ใส่ `prisma` ใน `dependencies` ด้วยเพื่อให้คำสั่ง `npx prisma migrate deploy` ใน Production Docker ทำงานได้โดยไม่ต้องโหลดใหม่):

```bash
cd apps/task-tracker/backend
npm install express cors cookie-parser helmet express-rate-limit zod pino pino-http dotenv bcryptjs jsonwebtoken @prisma/client @prisma/adapter-pg pg prisma ioredis @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
npm install -D typescript tsx @types/node @types/express @types/cors @types/cookie-parser @types/bcryptjs @types/jsonwebtoken @types/pg vitest supertest @types/supertest
```

### 2. ตั้งค่า `tsconfig.json`

`tsconfig.json` คือไฟล์บอกตัวคอมไพล์ TypeScript (`tsc`) ว่าจะแปลงโค้ดใน `src/` ไปไว้ใน `dist/` ด้วยกติกาแบบไหน:
- `module` / `moduleResolution: "NodeNext"`: ให้ทำงานเข้ากับ Node.js ESM (`"type": "module"`)
- `strict: true`: บังคับตรวจ Type เข้มงวดเพื่อกันบั๊ก `undefined` ตั้งแต่ก่อนรัน
- `exclude: ["src/__tests__"]`: ไม่เอาไฟล์เทสต์ไปปนในโฟลเดอร์ `dist/` ตอน build ขึ้น Production

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "types": ["node"],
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

### 3. ตรวจ `.env` แบบ Fail-Fast (`src/config/env.ts`)

`src/config/env.ts` คือ **จุดอ่านค่า `.env` กลางของทั้ง Backend** แทนที่จะเขียน `process.env.XXX` กระจายไปทั่วโค้ด เราเอามาตรวจผ่าน Zod ในไฟล์นี้ที่เดียว หากลืมตั้งค่าหรือใส่ผิดรูปแบบ แอปจะฟ้องชื่อตัวแปรที่ขาดแล้วปิดตัวเองทันที (`process.exit(1)`) และไฟล์อื่นจะได้ตัวแปร `env` ที่มี Type ถูกต้องพร้อมใช้งาน

```ts
import { flattenError, z } from 'zod';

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
  S3_ENDPOINT: z.url(),
  S3_PUBLIC_ENDPOINT: z.url().optional(),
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
  console.error('Invalid environment variables:', flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
```

### 4. Middleware ตรวจ Body และจัดการ Error กลาง

- **`src/middleware/validate.middleware.ts`** — ทำหน้าที่เป็น "ด่านตรวจของ" ก่อนคำขอจะไปถึง Controller โดยใช้ Zod เช็ก `req.body` ถ้าส่งข้อมูลไม่ครบหรือผิดชนิดจะตอบ `400 Bad Request` กลับทันที ทำให้ Controller ไม่ต้องเขียน `if/else` ตรวจข้อมูลซ้ำซาก
- **`src/middleware/error.middleware.ts`** — ทำหน้าที่เป็น "ตัวรับจบ Error กลาง" ของทั้งแอป หากโค้ดส่วนไหน `throw new HttpError(404, ...)` จะถูกส่งกลับเป็น JSON สวยงาม ส่วน Error แปลก ๆ ที่ไม่ได้คาดคิดจะตอบ `500` โดยไม่ปล่อยข้อมูลระบบภายในหลุดออกไปให้ผู้ใช้

`src/middleware/validate.middleware.ts`:

```ts
import type { NextFunction, Request, Response } from 'express';
import { flattenError, type ZodType } from 'zod';

export function validateBody(schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: flattenError(result.error).fieldErrors,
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

### 5. สร้าง `/api/health` (`src/routes/health.routes.ts`)

`health.routes.ts` คือ Endpoint สำหรับให้ **Docker Healthcheck และ Render** ยิงเข้ามาเช็กทุก ๆ ไม่กี่วินาทีว่าเซิร์ฟเวอร์ยังทำงานปกติหรือไม่ โดยจะลองยิง `SELECT 1` เช็ก PostgreSQL (ต้องผ่าน ไม่งั้นตอบ `503`) และเช็ก Redis (ถ้าล่มยังตอบ `200` แต่ระบุเป็น `degraded`)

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

### 6. เชื่อมทุกอย่างใน `src/app.ts` และ `src/server.ts`

เราตั้งใจแยกจุดเริ่มต้นของ Backend ออกเป็น 2 ไฟล์:
- **`src/app.ts`** — ประกอบร่าง Express App (ติดตั้ง Middleware ความปลอดภัย, CORS, Logger, Rate Limit, Routes และ Error Handler) แต่ **ยังไม่เปิดพอร์ต** เพื่อให้ Vitest/Supertest import ไปทดสอบได้ตรง ๆ
- **`src/server.ts`** — ไฟล์ที่ใช้รันจริง ทำหน้าที่โหลด `.env`, สั่ง `app.listen(env.PORT)` เปิดรับทราฟฟิก และดักสัญญาณ `SIGTERM` เพื่อปิดเซิร์ฟเวอร์อย่างนุ่มนวลตอน Docker/Render รีสตาร์ต

```ts
// src/app.ts
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { healthRouter } from './routes/health.routes.js';
import { errorMiddleware } from './middleware/error.middleware.js';

export const app = express();

// เชื่อถือ Reverse Proxy ตัวแรก (Nginx ในเครื่อง / Render Ingress บน Cloud)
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

## จุดตรวจสอบก่อนไปต่อ

หลังเปิด PostgreSQL ในบท `01-02` แล้ว รัน `npm run dev` และยิงทดสอบ `/api/health`:

```bash
curl -i http://localhost:4000/api/health
```

ผลลัพธ์ที่คาดหวัง: `HTTP/1.1 200 OK`, JSON `{"status":"ok","db":"ok","redis":"degraded",...}` และมี Security Headers จาก `helmet` (`x-content-type-options: nosniff`)

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ลืมใส่ `app.set('trust proxy', 1)`:** เมื่อแอปอยู่หลัง Nginx หรือ Render Proxy ตัว Express จะเห็น IP ของ Proxy แทน IP จริงของผู้ใช้ ทำให้ `express-rate-limit` เหมารวมผู้ใช้ทุกคนเป็น IP เดียว และอาจทำให้ `Secure` cookie ทำงานผิดพลาด

> [!WARNING]
> **ตั้ง `CORS_ORIGIN=*` คู่กับ `credentials: true`:** เบราว์เซอร์ห้ามใช้ wildcard `*` เมื่อมีการส่ง `HttpOnly` Cookie เด็ดขาด ต้องระบุ Origin แบบเจาะจงเสมอ (`http://localhost:5173` ในเครื่อง หรือ `https://tasks.katapat.dev` บน Production)

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why separate `app.ts` from `server.ts` and handle `SIGTERM`? (ทำไมต้องแยก `app.ts` กับ `server.ts` และดัก `SIGTERM`)
"การแยก `app.ts` ทำให้ Integration Test (Supertest) import Express app ไปยิงทดสอบตรง ๆ ได้โดยไม่ต้องเปิดพอร์ตจริง ส่วนการดัก `SIGTERM` ทำให้เกิด **Graceful Shutdown** เวลา Docker หรือ Render สั่งรีสตาร์ตคอนเทนเนอร์ โดยจะเคลียร์ Request ที่ค้างอยู่ให้เสร็จก่อนปิดโปรเซส แทนที่จะตัดสายผู้ใช้กลางคัน"

### Q: Why return `200` with `redis: "degraded"` when Redis is down, but `503` when PostgreSQL is down? (ทำไม Redis ล่มยังตอบ `200` แต่ DB ล่มตอบ `503`)
"PostgreSQL เป็น Hard Dependency ถ้าล่มคือระบบล็อกอินและ CRUD ทำงานไม่ได้เลย จึงต้องตอบ `503` เพื่อให้ Docker/Render รู้ว่าคอนเทนเนอร์ไม่พร้อมรับงาน ส่วน Redis เป็นแค่ Cache เสริม ถ้าล่มระบบยังสลับไปอ่าน PostgreSQL ได้ 100% การตอบ `200` พร้อม `degraded` ช่วยป้องกันไม่ให้ระบบสั่งรีสตาร์ตคอนเทนเนอร์วนลูปโดยไม่จำเป็น"
