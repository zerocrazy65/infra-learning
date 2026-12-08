---
id: "01-03"
module: "01-local-backend"
moduleTitle: "Local Backend API"
order: 6
title: "JWT Authentication with HttpOnly Cookies"
subtitle: "Secure cookie sessions across *.katapat.dev vs localStorage Bearer trade-offs"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["JWT", "bcryptjs", "cookie-parser", "HttpOnly Cookie", "CORS"]
checklist:
  - "Implement auth.service.ts with bcrypt password hashing and JWT sign/verify"
  - "Implement auth.controller.ts setting HttpOnly; SameSite=Lax; Secure cookies with optional COOKIE_DOMAIN"
  - "Add POST /api/auth/register, POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me"
  - "Verify login sets Set-Cookie header and /api/auth/me returns the logged-in user"
---

## Why This Matters

Storing JWTs in `localStorage` is common in beginner tutorials, but any XSS script on the page can steal `localStorage.getItem('token')`. Storing the JWT inside an **`HttpOnly` Cookie** makes it invisible to JavaScript (`document.cookie` cannot read it). Because you own **`*.katapat.dev`**, placing the frontend at `tasks.katapat.dev` and backend at `api.tasks.katapat.dev` keeps both under the same parent site (`katapat.dev`), so `Domain=.katapat.dev; SameSite=Lax; Secure; HttpOnly` works cleanly across Safari, Chrome, and Firefox without third-party cookie blocking.

## Tools & Core Concepts

- **`HttpOnly`:** Prevents client-side JavaScript from reading the cookie (mitigates XSS token theft).
- **`Secure`:** Ensures the browser transmits the cookie only over HTTPS (`true` in production, `false` on local `http://localhost`).
- **`SameSite=Lax`:** Blocks cross-site POST/PUT/DELETE requests from attaching the cookie (strong baseline CSRF protection) while allowing normal top-level navigation.
- **`Domain=.katapat.dev`:** Allows `api.tasks.katapat.dev` to set a cookie that the browser sends back when `tasks.katapat.dev` calls the API with `credentials: 'include'`.

| Comparison | `HttpOnly` Cookie *(Used Here)* | `localStorage` + `Authorization: Bearer` |
|---|---|---|
| **XSS Token Theft** | Protected (JS cannot read cookie) | Vulnerable (any injected script can read) |
| **CSRF Risk** | Mitigated via `SameSite=Lax` + explicit CORS | Immune (browser never auto-sends headers) |
| **Free-Tier Cross-Domain** | Needs shared parent domain (`*.katapat.dev`) OR Vercel `/api/*` rewrite proxy | Works across `*.vercel.app` ↔ `*.onrender.com` immediately |
| **Logout** | Server calls `res.clearCookie()` | Client calls `localStorage.removeItem()` |

## Step-by-Step Build Guide

### 1. Auth Service (`src/services/auth.service.ts`)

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
  const user = await prisma.user.create({
    data: { email: input.email, name: input.name, passwordHash },
    select: { id: true, email: true, name: true, createdAt: true },
  });
  return user;
}

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new HttpError(401, 'Invalid email or password');

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new HttpError(401, 'Invalid email or password');

  return { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
}
```

### 2. Auth Middleware (`src/middleware/auth.middleware.ts`)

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

### 3. Cookie Helper & Auth Controller (`src/controllers/auth.controller.ts`)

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

### 4. Auth Routes with Stricter Rate Limit (`src/routes/auth.routes.ts`)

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

Mount `app.use('/api/auth', authRouter)` in `src/app.ts`.

## Verification Checkpoint

Test the full cookie lifecycle using `curl`'s cookie jar (`-c` saves cookies, `-b` sends them back):

```bash
curl -i -c /tmp/cookies.txt -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@katapat.dev","password":"DemoPass123!"}'

curl -i -b /tmp/cookies.txt http://localhost:4000/api/auth/me
```

Expected: Login responds `200 OK` with `Set-Cookie: task_tracker_token=...; HttpOnly; SameSite=Lax`, and `/api/auth/me` returns the demo user JSON.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Cookie disappears on `res.clearCookie()` in Production:** `clearCookie` MUST pass the exact same `path` and `domain` (`COOKIE_DOMAIN=.katapat.dev`) that were used in `res.cookie()`. Otherwise the browser keeps the original cookie alive!

> [!WARNING]
> **Local dev `COOKIE_DOMAIN` must be blank:** Never set `COOKIE_DOMAIN=.katapat.dev` while developing on `localhost`—browsers reject cookies whose `Domain` does not match `localhost`. Leave `COOKIE_DOMAIN=` empty locally.

## Interview Deep-Dive

### Q: Why choose `HttpOnly` cookies over `localStorage` for storing JWTs, and what deployment detail did it require?
"Storing JWTs in `localStorage` exposes them to any XSS script running on the page. Placing the JWT inside an `HttpOnly; Secure; SameSite=Lax` cookie blocks JavaScript access completely while protecting against most CSRF attacks. On free-tier subdomains like `vercel.app` and `onrender.com`, browsers treat them as different sites and block third-party cookies—so we solve this cleanly either by attaching custom subdomains under the same root domain (`tasks.katapat.dev` and `api.tasks.katapat.dev` with `Domain=.katapat.dev`) or by proxying `/api/*` through Vercel rewrites."

### Q: Why return `"Invalid email or password"` for both unknown emails and wrong passwords?
"Returning different error messages ('User not found' vs 'Wrong password') enables **account enumeration**, letting attackers discover which emails are registered on your service."
