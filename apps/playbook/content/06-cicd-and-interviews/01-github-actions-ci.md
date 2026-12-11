---
id: "06-01"
module: "06-cicd-and-interviews"
moduleTitle: "CI/CD และเตรียมสัมภาษณ์"
order: 18
title: "สร้าง GitHub Actions CI (Typecheck, Vitest และ Docker Build)"
subtitle: "รันเทสต์ทั้ง Backend/Frontend และทดลอง Build Dockerfile อัตโนมัติทุกครั้งที่ Push หรือเปิด PR"
estimatedMinutes: 30
difficulty: "intermediate"
tools: ["GitHub Actions", "YAML", "Vitest", "TypeScript", "Docker Buildx"]
diagram: "cicd-pipeline"
checklist:
  - "ตรวจสอบไฟล์ .github/workflows/ci.yml ที่รันตรวจ apps/playbook อยู่แล้ว"
  - "เปิดใช้งาน Job ของ task-tracker-backend และ task-tracker-frontend (typecheck, Vitest, build)"
  - "เปิดใช้งาน Job docker-build เพื่อตรวจว่า Dockerfile ทั้งสองฝั่ง Build ผ่านจริงบน linux/amd64"
  - "Push โค้ดขึ้น GitHub และยืนยันว่าทุก Job ในแท็บ Actions ขึ้นสีเขียวทั้งหมด"
---

## ทำไมเรื่องนี้ถึงสำคัญ

Continuous Integration (CI) เปลี่ยนคำพูดว่า *"ในเครื่องผมรันได้นะ"* ให้กลายเป็นหลักฐานตรวจสอบอัตโนมัติทุกครั้งที่ Commit หรือเปิด PR และการเพิ่ม **Docker build verification job** เข้าไปนอกเหนือจาก Typecheck และ Vitest ช่วยดักจับ `Dockerfile` ที่พังได้ก่อนจะ Merge เข้า `main` แล้วไปพังตอน Render ดีพลอย

## เครื่องมือและแนวคิดหลัก

- **Workflow Triggers (`push` & `pull_request`):** สั่งรันอัตโนมัติบนทุก PR และทุกครั้งที่ push เข้า `main`
- **รันแบบขนาน (Parallel Jobs):** `playbook`, `task-tracker-backend`, `task-tracker-frontend` รันพร้อมกันบน Ubuntu runner แยกเครื่อง ช่วยให้จบทั้ง Pipeline ภายใน ~60–90 วินาที
- **Caching (`npm` + Docker GHA cache):** ใช้ `actions/setup-node` (`cache: npm`) และ `docker/build-push-action` (`cache-from: type=gha`) เพื่อลดเวลารอบถัดไป
- **เชื่อมต่อ CD อัตโนมัติ:** เมื่อ CI เขียวและ Merge เข้า `main` ตัว Vercel และ Render จะดึง Commit ใหม่ไป Build และ Deploy เองทันที

## ขั้นตอนการลงมือสร้าง

### 1. อัปเดต `.github/workflows/ci.yml` ให้ครบทุก Job (เมื่อทำ Phase 4 เสร็จ)

GitHub จะอ่านไฟล์ YAML ทุกไฟล์ในโฟลเดอร์ `.github/workflows/` โดยอัตโนมัติ — ไฟล์ `ci.yml` นี้กำหนด 4 งาน (Jobs) ที่รันทุกครั้งที่ Push หรือเปิด PR เข้า `main`:
- **`playbook`** — ตรวจ typecheck, test และ build ของเว็บ Playbook
- **`task-tracker-backend`** — รัน `prisma generate`, `typecheck`, `vitest` และ `build` ของ API (ใช้ค่า env จำลองสำหรับโหมด test)
- **`task-tracker-frontend`** — รัน `typecheck`, `vitest` และ `vite build` ของฝั่ง React
- **`docker-build`** — รอให้ทั้ง 2 งานข้างบนผ่านก่อน (`needs:`) แล้วทดลอง build Dockerfile ทั้งคู่บน Linux จริง (`push: false`) เพื่อดักจับปัญหา Docker ก่อน Merge

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  playbook:
    name: Playbook (Typecheck, Test, Build)
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: apps/playbook
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
          cache-dependency-path: apps/playbook/package-lock.json
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build

  task-tracker-backend:
    name: Task Tracker Backend (Typecheck & Vitest)
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: apps/task-tracker/backend
    env:
      NODE_ENV: test
      DATABASE_URL: postgresql://postgres:postgres@localhost:5432/task_tracker
      DIRECT_URL: postgresql://postgres:postgres@localhost:5432/task_tracker
      JWT_SECRET: ci-test-secret-key-at-least-32-characters-long
      S3_ENDPOINT: http://localhost:9000
      S3_BUCKET: task-attachments
      S3_ACCESS_KEY_ID: test
      S3_SECRET_ACCESS_KEY: test
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
          cache-dependency-path: apps/task-tracker/backend/package-lock.json
      - run: npm ci
      - run: npx prisma generate
      - run: npm run typecheck
      - run: npm test
      - run: npm run build

  task-tracker-frontend:
    name: Task Tracker Frontend (Typecheck, Vitest, Build)
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: apps/task-tracker/frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
          cache-dependency-path: apps/task-tracker/frontend/package-lock.json
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build

  docker-build:
    name: Verify Dockerfiles Build
    runs-on: ubuntu-latest
    needs: [task-tracker-backend, task-tracker-frontend]
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/build-push-action@v6
        with:
          context: apps/task-tracker/backend
          push: false
          cache-from: type=gha
          cache-to: type=gha,mode=max
      - uses: docker/build-push-action@v6
        with:
          context: apps/task-tracker/frontend
          push: false
          build-args: VITE_API_URL=https://api.tasks.katapat.dev
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

### 2. เปิด Branch Protection (แนวปฏิบัติที่ดี)

ไปที่ GitHub → **Settings → Branches → Branch protection rules (`main`)** แล้วติ๊กบังคับให้ Status Checks (`task-tracker-backend`, `task-tracker-frontend`, `docker-build`) ต้องผ่านก่อนจึงจะ Merge PR ได้

## จุดตรวจสอบก่อนไปต่อ

Push ขึ้น GitHub แล้วเปิดแท็บ **Actions**:
- ทุก Job ขึ้นเครื่องหมายถูกสีเขียว
- `docker-build` รัน `push: false` ผ่านครบทั้ง 2 Dockerfile บน `linux/amd64`

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ลืมรัน `npx prisma generate` ก่อน `tsc --noEmit` บน CI:** เครื่อง Runner ใหม่ของ GitHub Actions ยังไม่มี Type ของ `@prisma/client` ใน `node_modules/.prisma` ต้องรัน `npx prisma generate` ก่อน `typecheck` และ `test` เสมอ

> [!TIP]
> **ทำไมใช้ `npm ci` แทน `npm install` ใน CI และ Dockerfile?** เพราะ `npm ci` ติดตั้งเวอร์ชันตรงตาม `package-lock.json` เป๊ะ ไม่แก้ lockfile เอง และทำงานเร็วกว่าบนคอนเทนเนอร์สะอาด

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why include a Docker build check in GitHub Actions if you aren't pushing the image to a registry? (ทำไมต้องใส่ขั้น Docker build ใน CI ทั้งที่ไม่ได้ push ไป Docker Hub)
"Unit test และ `tsc` รันบน Ubuntu Host ของ GitHub Actions ซึ่งต่างจาก Alpine Container จริง การรัน `docker build` (`push: false`) บนทุก PR ช่วยจับข้อผิดพลาดเรื่อง `COPY` path, ไลบรารี `openssl` ที่ขาดบน Alpine หรือ `.dockerignore` ผิดพลาดได้ **ก่อน** จะ Merge แล้วไปพังตอน Render ดีพลอย"

### Q: Why use `npm ci` instead of `npm install` in CI pipelines and Dockerfiles? (ทำไมต้องใช้ `npm ci` แทน `npm install` ใน CI/Docker)
"`npm ci` ทำ Clean Install แบบ Deterministic ตรงตาม `package-lock.json` เท่านั้น และจะฟ้อง error ทันทีหาก `package.json` ไม่ตรงกับ lockfile ทำให้มั่นใจว่าเครื่อง Dev, CI และ Render ใช้ชุด Dependency เดียวกัน 100%"
