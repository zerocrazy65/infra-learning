---
id: "02-01"
module: "02-local-frontend"
moduleTitle: "Local Frontend App"
order: 8
title: "React + Vite + Tailwind Setup & Cookie API Client"
subtitle: "Configure VITE_API_URL, credentials: 'include', AuthContext, and protected routes"
estimatedMinutes: 30
difficulty: "beginner"
tools: ["React", "Vite", "TypeScript", "Tailwind CSS", "React Router"]
checklist:
  - "Initialize apps/task-tracker/frontend with React, Vite, TypeScript, Tailwind CSS, and React Router"
  - "Create src/lib/api.ts with credentials: 'include' and VITE_API_URL support"
  - "Implement AuthContext calling GET /api/auth/me on mount for seamless cookie session restore"
  - "Build LoginPage, RegisterPage, and ProtectedRoute redirect flow"
---

## Why This Matters

Because our backend uses **`HttpOnly` Cookies**, the React app never reads or stores a raw JWT token! Instead, every `fetch()` call passes `credentials: 'include'`, and on page reload `AuthContext` calls `GET /api/auth/me` to ask the backend who is logged in. Understanding how `VITE_API_URL` works across three modes—direct local dev (`http://localhost:4000`), Docker Compose Nginx same-origin (`""`), and Production (`https://api.tasks.katapat.dev`)—is essential for clean frontend deployments.

## Tools & Core Concepts

- **Vite Build-Time Env Vars (`import.meta.env.VITE_API_URL`):** Substituted statically during `vite build`. Setting `VITE_API_URL=""` makes requests go to relative `/api/...` (perfect behind Nginx Reverse Proxy or Vercel rewrites!).
- **`credentials: 'include'`:** Required on cross-origin `fetch()` calls (like `localhost:5173` → `localhost:4000` or `tasks.katapat.dev` → `api.tasks.katapat.dev`) so the browser sends and stores `HttpOnly` cookies.
- **Session Bootstrapping (`/api/auth/me`):** Keeps auth state authoritative on the server; if a cookie expires or is cleared, the frontend automatically redirects to `/login`.

## Step-by-Step Build Guide

### 1. Initialize Frontend Dependencies (`apps/task-tracker/frontend/package.json`)

```bash
cd apps/task-tracker/frontend
npm install react react-dom react-router-dom lucide-react
npm install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom tailwindcss @tailwindcss/vite vitest jsdom @testing-library/react @testing-library/jest-dom
```

Configure `vite.config.ts`:

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
```

### 2. Create the Cookie-Aware API Client (`src/lib/api.ts`)

```ts
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.error ?? 'Request failed');
  }
  return data as T;
}
```

### 3. Build `src/context/AuthContext.tsx`

```tsx
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '../lib/api';

export interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ user: User }>('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const res = await apiFetch<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setUser(res.user);
  }

  async function register(name: string, email: string, password: string) {
    const res = await apiFetch<{ user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setUser(res.user);
  }

  async function logout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
```

### 4. Wire Routes in `src/App.tsx`

```tsx
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center">Checking session...</div>;
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
```

## Verification Checkpoint

1. Create `apps/task-tracker/frontend/.env` with `VITE_API_URL=http://localhost:4000`.
2. Run `npm run dev` (frontend on `:5173`) while backend runs on `:4000`.
3. Log in with `demo@katapat.dev` / `DemoPass123!`, open DevTools → **Application → Cookies**, and confirm `task_tracker_token` has `HttpOnly` checked. Refresh the page and verify you remain logged in.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Forgot `credentials: 'include'`:** Without it, login returns `200 OK` and sends `Set-Cookie`, **but the browser silently discards the cookie**, causing `/api/auth/me` to immediately return `401 Unauthorized`.

> [!WARNING]
> **Vite env vars are baked at build time, NOT runtime!** If you change `VITE_API_URL` in Docker or Vercel, you must rebuild the frontend bundle (in Docker, pass it as a `build` `ARG`, covered in Chapter `04-01`).

## Interview Deep-Dive

### Q: Why can't a React SPA read an `HttpOnly` cookie directly to decide whether to show the Dashboard?
"By design, `HttpOnly` hides the cookie from JavaScript so XSS scripts can't steal it. Therefore, on initial mount our `AuthProvider` calls `GET /api/auth/me` with `credentials: 'include'`. The browser attaches the cookie automatically, the backend verifies the JWT, and returns the user profile (or `401` if unauthenticated)."

### Q: What is the difference between a runtime environment variable and a Vite build-time environment variable?
"Node.js reads `process.env` dynamically when the container starts, so one Docker image can run in staging or production with different `.env` values. Vite statically replaces `import.meta.env.VITE_*` strings during `vite build` when producing static JS bundles—meaning frontend env values must be supplied at build time."
