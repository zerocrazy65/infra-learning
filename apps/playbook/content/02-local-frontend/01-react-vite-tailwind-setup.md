---
id: "02-01"
module: "02-local-frontend"
moduleTitle: "สร้าง Local Frontend App"
order: 8
title: "ตั้งค่า React + Vite + Tailwind และ API Client สำหรับ Cookie"
subtitle: "จัดการ VITE_API_URL, credentials: 'include', AuthContext และ Protected Routes"
estimatedMinutes: 30
difficulty: "beginner"
tools: ["React", "Vite", "TypeScript", "Tailwind CSS", "React Router"]
checklist:
  - "ติดตั้ง React, Vite, TypeScript, Tailwind CSS และ React Router ใน apps/task-tracker/frontend"
  - "สร้าง src/lib/api.ts ที่แนบ credentials: 'include' และอ่าน VITE_API_URL"
  - "สร้าง AuthContext เรียก GET /api/auth/me ตอนเปิดหน้าเพื่อกู้คืน Session จาก HttpOnly Cookie"
  - "สร้าง LoginPage, RegisterPage และ ProtectedRoute สำหรับสลับเส้นทางอัตโนมัติ"
---

## ทำไมเรื่องนี้ถึงสำคัญ

เพราะ Backend ของเราใช้ **`HttpOnly` Cookie** แอป React จึงไม่มีวันอ่าน JWT ออกมาเก็บเองได้ แต่จะใช้วิธีแนบ `credentials: 'include'` ในทุกคำสั่ง `fetch()` และให้ `AuthContext` เรียก `GET /api/auth/me` ตอนเปิดแอปแทน นอกจากนี้ การเข้าใจวิธีทำงานของ `VITE_API_URL` ใน 3 โหมด — รันแยกในเครื่อง (`http://localhost:4000`), รันหลัง Nginx Compose (`""`) และรันบน Production (`https://api.tasks.katapat.dev`) — คือพื้นฐานสำคัญของการ Deploy Frontend

## เครื่องมือและแนวคิดหลัก

- **Build-Time Env Vars (`import.meta.env.VITE_API_URL`):** Vite จะแทนค่าคงที่ลงในไฟล์ JS ตอนสั่ง `vite build` ถ้าตั้ง `VITE_API_URL=""` คำขอจะวิ่งเป็น relative path `/api/...` (เหมาะสุดสำหรับ Nginx Reverse Proxy หรือ Vercel Rewrite)
- **`credentials: 'include'`:** จำเป็นมากสำหรับการยิง `fetch()` ข้าม origin (`localhost:5173` → `localhost:4000` หรือ `tasks.katapat.dev` → `api.tasks.katapat.dev`) เพื่อให้เบราว์เซอร์ยอมรับและส่ง `HttpOnly` Cookie กลับไป
- **Session Bootstrapping (`/api/auth/me`):** ให้ Backend เป็นแหล่งข้อมูลจริงเพียงหนึ่งเดียว หากคุกกี้หมดอายุ หน้าเว็บจะพาไป `/login` โดยอัตโนมัติ

## ขั้นตอนการลงมือสร้าง

### 1. ติดตั้ง Dependencies ของ Frontend (`apps/task-tracker/frontend`)

```bash
cd apps/task-tracker/frontend
npm install react react-dom react-router-dom lucide-react
npm install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom tailwindcss @tailwindcss/vite vitest jsdom @testing-library/react @testing-library/jest-dom
```

ตั้งค่า `vite.config.ts` (ไฟล์ตั้งค่าหลักของตัว Build หน้าบ้าน ช่วยเปิดปลั๊กอิน React + Tailwind CSS และตั้งค่า Vitest ให้จำลอง DOM ของเบราว์เซอร์ผ่าน `jsdom` ตอนรันเทสต์):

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

### 2. สร้าง API Client ที่รองรับ Cookie (`src/lib/api.ts`)

`src/lib/api.ts` คือ **ฟังก์ชันห่อ `fetch()` กลางของทั้ง Frontend** สร้างไว้เพื่อจะได้ไม่ต้องเขียน `VITE_API_URL`, `credentials: 'include'`, header `Content-Type` และโค้ดดัก error ซ้ำในทุกหน้า ถ้าเปลี่ยนโดเมน API ในอนาคตก็แก้ที่เดียวจบ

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

### 3. สร้าง `src/context/AuthContext.tsx`

`AuthContext.tsx` คือ **ที่เก็บสถานะการล็อกอินกลาง (Global State)** เพื่อให้ทุกหน้าเรียกใช้ `user`, `loading`, `login()`, `register()`, `logout()` ผ่านฮุก `useAuth()` ได้สะดวก และทันทีที่เปิดแอป `useEffect` จะยิง `GET /api/auth/me` ไปถาม Backend ว่าคุกกี้ที่มีอยู่ยังใช้ได้ไหม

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

### 4. เชื่อม Route และ ProtectedRoute (`src/App.tsx`)

`src/App.tsx` คือจุดรวมเส้นทางหน้าเว็บทั้งหมด (`/login`, `/register`, `/`) โดยมีคอมโพเนนต์ `ProtectedRoute` คอยครอบหน้า Dashboard ไว้ — ถ้ายังเช็ก session ไม่เสร็จจะแสดงข้อความรอ และถ้ายังไม่ได้ล็อกอินจะดีดกลับไปหน้า `/login` อัตโนมัติ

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

## จุดตรวจสอบก่อนไปต่อ

1. สร้างไฟล์ `apps/task-tracker/frontend/.env` ใส่ `VITE_API_URL=http://localhost:4000`
2. รัน `npm run dev` (พอร์ต `5173`) คู่กับ Backend พอร์ต `4000`
3. ล็อกอินด้วย `demo@katapat.dev` / `DemoPass123!` แล้วเปิด DevTools → **Application → Cookies** ยืนยันว่า `task_tracker_token` มีเครื่องหมาย `HttpOnly` ติ๊กอยู่ และลองกด Refresh หน้าเว็บแล้ว session ยังคงอยู่

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ลืมใส่ `credentials: 'include'`:** ถ้าลืม ตัว login จะตอบ `200 OK` พร้อมส่ง `Set-Cookie` กลับมา แต่เบราว์เซอร์จะ **ทิ้งคุกกี้นั้นเงียบ ๆ** ทำให้คำสั่ง `/api/auth/me` ถัดไปเด้ง `401 Unauthorized` ทันที

> [!WARNING]
> **ตัวแปร `VITE_*` ถูกฝังตอน Build ไม่ใช่ตอน Runtime:** หากเปลี่ยนค่า `VITE_API_URL` ใน Docker หรือ Vercel ต้องสั่ง build ใหม่เสมอ (ใน Dockerfile เราส่งเข้าผ่าน `ARG VITE_API_URL` ในบท `04-01`)

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why can't a React SPA read an `HttpOnly` cookie directly to check login state? (ทำไม React อ่าน `HttpOnly` Cookie ตรง ๆ เพื่อเช็กสถานะล็อกอินไม่ได้)
"เพราะ `HttpOnly` ถูกออกแบบมาเพื่อซ่อนคุกกี้จาก JavaScript ป้องกัน XSS ขโมย Token ดังนั้นตอนเปิดแอป `AuthProvider` จึงเรียก `GET /api/auth/me` พร้อม `credentials: 'include'` เพื่อให้เบราว์เซอร์แนบคุกกี้อัตโนมัติ และให้ Backend เป็นคนตรวจ JWT แล้วส่งข้อมูลผู้ใช้กลับมา"

### Q: What is the difference between runtime environment variables and Vite build-time environment variables? (ตัวแปร Env แบบ Runtime ต่างจาก Build-Time ของ Vite ยังไง)
"Node.js อ่าน `process.env` สดตอนคอนเทนเนอร์สตาร์ต ทำให้ Docker Image เดียวรันได้ทั้ง Staging และ Production แค่เปลี่ยน `.env` แต่ Vite แทนที่ `import.meta.env.VITE_*` เป็นข้อความคงที่ตอน `vite build` ผลิตไฟล์ Static JS ดังนั้นต้องส่งค่าที่ถูกต้องตั้งแต่ขั้นตอน Build"
