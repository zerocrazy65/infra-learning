---
id: "01-03"
module: "01-local-backend"
moduleTitle: "สร้าง Local Backend API"
order: 6
title: "ระบบยืนยันตัวตน JWT ด้วย HttpOnly Cookie"
subtitle: "จัดการคุกกี้ข้ามซับโดเมน *.katapat.dev อย่างปลอดภัย พร้อมเทียบกับ localStorage Bearer"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["JWT", "bcryptjs", "cookie-parser", "HttpOnly Cookie", "CORS"]
checklist:
  - "เขียน auth.service.ts สำหรับแฮชรหัสผ่านด้วย bcrypt และเซ็น/ตรวจสอบ JWT"
  - "เขียน auth.controller.ts ตั้งค่า HttpOnly; SameSite=Lax; Secure cookie พร้อมรองรับ COOKIE_DOMAIN"
  - "สร้างครบ 4 เส้นทาง: POST /api/auth/register, /login, /logout และ GET /api/auth/me"
  - "ทดสอบ login ด้วย curl -c และเช็ก /api/auth/me ด้วย curl -b ให้ผ่าน"
---

## ทำไมเรื่องนี้ถึงสำคัญ

การเก็บ JWT ใน `localStorage` เป็นวิธีที่พบบ่อยในบทเรียนทั่วไป แต่มีจุดอ่อนคือหากหน้าเว็บโดนช่องโหว่ XSS สคริปต์แปลกปลอมจะอ่าน `localStorage.getItem('token')` ไปใช้ได้ทันที การเปลี่ยนมาเก็บ JWT ไว้ใน **`HttpOnly` Cookie** จะซ่อน Token จาก JavaScript ฝั่งเบราว์เซอร์ทั้งหมด และเพราะคุณมีโดเมน **`*.katapat.dev`** การวาง Frontend ที่ `tasks.katapat.dev` และ Backend ที่ `api.tasks.katapat.dev` ทำให้ทั้งคู่อยู่ใต้ Root Domain เดียวกัน สามารถใช้ `Domain=.katapat.dev; SameSite=Lax; Secure; HttpOnly` ได้อย่างสมบูรณ์ทุกเบราว์เซอร์โดยไม่โดนบล็อก Third-party Cookie

## เครื่องมือและแนวคิดหลัก

- **`HttpOnly`:** ปิดกั้นไม่ให้ JavaScript (`document.cookie`) อ่านค่าคุกกี้ได้ (กัน XSS ขโมย Token)
- **`Secure`:** บังคับส่งคุกกี้ผ่าน HTTPS เท่านั้น (`true` บน Production, `false` ตอนรัน `http://localhost`)
- **`SameSite=Lax`:** ป้องกันเว็บอื่นแอบยิงคำสั่ง POST/PUT/DELETE พร้อมแนบคุกกี้ของเรา (ช่วยกัน CSRF พื้นฐาน) แต่ยังรองรับการคลิกลิงก์เข้าเว็บปกติ
- **`Domain=.katapat.dev`:** ให้ `api.tasks.katapat.dev` ตั้งคุกกี้ที่เบราว์เซอร์ยอมส่งกลับเมื่อ `tasks.katapat.dev` เรียก API ด้วย `credentials: 'include'`

| หัวข้อเปรียบเทียบ | `HttpOnly` Cookie *(ใช้ในโปรเจกต์นี้)* | `localStorage` + `Authorization: Bearer` |
|---|---|---|
| **ความปลอดภัยต่อ XSS** | สูง (JS อ่าน Token ไม่ได้) | เสี่ยง (สคริปต์ XSS อ่าน Token ออกไปได้) |
| **ความเสี่ยง CSRF** | ป้องกันด้วย `SameSite=Lax` + CORS เจาะจง | ไม่โดน CSRF (เบราว์เซอร์ไม่แนบ header อัตโนมัติ) |
| **การใช้งานข้ามโดเมน Free-Tier** | ใช้ Root Domain เดียวกัน (`*.katapat.dev`) หรือ Vercel `/api/*` rewrite proxy | ใช้งานข้าม `*.vercel.app` ↔ `*.onrender.com` ได้ทันที |
| **การ Logout** | เซิร์ฟเวอร์สั่ง `res.clearCookie()` | ฝั่ง Client ลบออกจาก `localStorage` |

## ขั้นตอนการลงมือสร้าง

### 1. เขียน Auth Service (`src/services/auth.service.ts`)

ชั้น **Service** คือส่วนที่รวมตรรกะทางธุรกิจล้วน ๆ โดยไม่ยุ่งกับ `req`/`res` ของ Express — ไฟล์นี้รับผิดชอบการแฮชและตรวจรหัสผ่านด้วย `bcrypt`, การสร้างและตรวจลายเซ็น JWT, รวมถึงการคุยกับตาราง `User` ในฐานข้อมูล ทำให้แยกทดสอบและนำกลับมาใช้ซ้ำได้ง่าย

```ts
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/error.middleware.js';

export interface JwtPayload {
  sub: string;
  email: string;
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAuthToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
  } catch {
    throw new HttpError(401, 'Invalid or expired session');
  }
}

export async function registerUser(input: {
  email: string;
  password: string;
  name: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new HttpError(409, 'Email is already registered');
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  return prisma.user.create({
    data: { email: input.email, name: input.name, passwordHash },
    select: { id: true, email: true, name: true, createdAt: true },
  });
}

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new HttpError(401, 'Invalid email or password');

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new HttpError(401, 'Invalid email or password');

  return { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
}
```

### 2. เขียน Auth Middleware (`src/middleware/auth.middleware.ts`)

`auth.middleware.ts` ทำหน้าที่เป็น **"ยามหน้าประตู"** สำหรับเส้นทาง API ที่ต้องล็อกอินก่อนใช้งาน โดยจะอ่าน JWT จาก `HttpOnly` Cookie ตรวจสอบว่ายังไม่หมดอายุ ถ้าผ่านจะแนบ `req.user` ไว้ให้ Controller ถัดไปใช้ แต่ถ้าไม่ผ่านจะดีดกลับด้วย `401 Unauthorized` ทันที

```ts
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { verifyAuthToken } from '../services/auth.service.js';

export interface AuthenticatedRequest extends Request {
  user?: { id: string; email: string };
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const token = req.cookies?.[env.COOKIE_NAME] as string | undefined;
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const payload = verifyAuthToken(token);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
}
```

### 3. เขียน Auth Controller พร้อมการตั้งค่าคุกกี้ (`src/controllers/auth.controller.ts`)

ชั้น **Controller** ทำหน้าที่เป็นตัวกลางฝั่ง HTTP: รับข้อมูลจาก `req.body`, เรียกฟังก์ชันใน `auth.service.ts`, จากนั้นจัดการสั่ง `res.cookie()` / `res.clearCookie()` ด้วยออปชันความปลอดภัย (`httpOnly`, `secure`, `sameSite`, `domain`) แล้วส่งผลลัพธ์ JSON กลับไปยังเบราว์เซอร์

```ts
import type { CookieOptions, Request, Response } from 'express';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import {
  authenticateUser,
  registerUser,
  signAuthToken,
} from '../services/auth.service.js';

function getCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

export async function register(req: Request, res: Response) {
  const user = await registerUser(req.body);
  const token = signAuthToken({ sub: user.id, email: user.email });
  res.cookie(env.COOKIE_NAME, token, getCookieOptions());
  res.status(201).json({ user });
}

export async function login(req: Request, res: Response) {
  const user = await authenticateUser(req.body.email, req.body.password);
  const token = signAuthToken({ sub: user.id, email: user.email });
  res.cookie(env.COOKIE_NAME, token, getCookieOptions());
  res.status(200).json({ user });
}

export function logout(_req: Request, res: Response) {
  res.clearCookie(env.COOKIE_NAME, {
    path: '/',
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  });
  res.status(200).json({ message: 'Logged out' });
}

export async function me(req: AuthenticatedRequest, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, email: true, name: true, createdAt: true },
  });
  if (!user) {
    res.status(401).json({ error: 'User no longer exists' });
    return;
  }
  res.status(200).json({ user });
}
```

### 4. เส้นทาง Auth พร้อม Rate Limit เข้มข้น (`src/routes/auth.routes.ts`)

ชั้น **Routes** คือแผนที่จับคู่ URL ของระบบสมาชิก (`/register`, `/login`, `/logout`, `/me`) เข้ากับ Middleware และ Controller โดยเราใส่ `authLimiter` (จำกัด 20 ครั้ง/15 นาที) กับ `validateBody` ไว้หน้า `/register` และ `/login` เพื่อกันการยิงเดารหัสผ่าน (Brute-Force)

```ts
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { login, logout, me, register } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72),
  name: z.string().min(1).max(80),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const authRouter = Router();

authRouter.post('/register', authLimiter, validateBody(registerSchema), register);
authRouter.post('/login', authLimiter, validateBody(loginSchema), login);
authRouter.post('/logout', logout);
authRouter.get('/me', requireAuth, me);
```

ผูก `app.use('/api/auth', authRouter)` ลงใน `src/app.ts`

## จุดตรวจสอบก่อนไปต่อ

ทดสอบวงจร Cookie ทั้งหมดด้วย `curl` (`-c` บันทึกคุกกี้, `-b` แนบคุกกี้กลับ):

```bash
curl -i -c /tmp/cookies.txt -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@katapat.dev","password":"DemoPass123!"}'

curl -i -b /tmp/cookies.txt http://localhost:4000/api/auth/me
```

ผลลัพธ์ที่คาดหวัง: `/login` ตอบ `200 OK` พร้อม header `Set-Cookie: task_tracker_token=...; HttpOnly; SameSite=Lax` และ `/api/auth/me` ส่งข้อมูลผู้ใช้กลับมา

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **Logout แล้วคุกกี้ไม่หายบน Production:** คำสั่ง `res.clearCookie()` ต้องส่ง `path` และ `domain` (`COOKIE_DOMAIN=.katapat.dev`) ให้ตรงกับตอน `res.cookie()` เป๊ะ ไม่อย่างนั้นเบราว์เซอร์จะถือว่าเป็นคนละตัวและไม่ลบคุกกี้เดิม

> [!WARNING]
> **ตอนรันในเครื่องต้องเว้น `COOKIE_DOMAIN=` ว่างไว้เสมอ:** ห้ามใส่ `COOKIE_DOMAIN=.katapat.dev` ตอนพัฒนาบน `localhost` เพราะเบราว์เซอร์จะปฏิเสธคุกกี้ที่โดเมนไม่ตรงกับ `localhost`

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why choose `HttpOnly` cookies over `localStorage` for storing JWTs, and what deployment setup did it require? (ทำไมเลือก `HttpOnly` Cookie แทน `localStorage` และต้องจัดการเรื่อง Deploy ยังไง)
"การเก็บ JWT ใน `localStorage` เสี่ยงถูกขโมยหากมีช่องโหว่ XSS แต่การเก็บใน `HttpOnly; Secure; SameSite=Lax` Cookie จะกัน JavaScript ไม่ให้เข้าถึง Token ได้เลย ส่วนข้อจำกัดเวลา Deploy ข้ามโดเมนฟรี (`*.vercel.app` กับ `*.onrender.com`) ที่เบราว์เซอร์บล็อก Third-party Cookie เราแก้ได้อย่างสะอาดด้วยการผูกซับโดเมนใต้โดเมนหลักเดียวกันคือ `tasks.katapat.dev` และ `api.tasks.katapat.dev` คู่กับ `Domain=.katapat.dev` (หรือใช้ Vercel `/api/*` rewrite proxy)"

### Q: Why return `"Invalid email or password"` for both missing users and wrong passwords? (ทำไมจึงตอบข้อความ error เดียวกันทั้งกรณีไม่มีอีเมลและรหัสผ่านผิด)
"ถ้าตอบแยกกันว่า 'ไม่พบอีเมลนี้' กับ 'รหัสผ่านผิด' จะเกิดช่องโหว่ **Account Enumeration** ทำให้ผู้โจมตีไล่สุ่มเช็กได้ว่าอีเมลไหนสมัครสมาชิกไว้บนระบบบ้าง"
