---
id: "00-03"
module: "00-roadmap"
moduleTitle: "ภาพรวมและสถาปัตยกรรมระบบ"
order: 3
title: "โครงสร้าง Monorepo, การจัดการ .env และ Git Workflow"
subtitle: "ทำความเข้าใจโครงสร้างโฟลเดอร์ apps/task-tracker กติกา Secrets และหลัก 12-Factor App"
estimatedMinutes: 20
difficulty: "beginner"
tools: ["Git", ".env", "Monorepo", "12-Factor App"]
checklist:
  - "สำรวจโครงสร้างไฟล์ทั้งหมดที่วางโครงไว้ใน apps/task-tracker/"
  - "เข้าใจความต่างระหว่าง .env (ความลับ, อยู่ใน .gitignore) กับ .env.example (เทมเพลตที่ commit ขึ้น Git)"
  - "เข้าใจเหตุผลที่ Backend แยกชั้น routes, controllers, services, middleware และ config"
  - "เติมไฟล์ apps/task-tracker/.env.example ให้ครบทุกตัวแปรสภาพแวดล้อม"
---

## ทำไมเรื่องนี้ถึงสำคัญ

การจัดโครงสร้างโฟลเดอร์ให้เป็นระเบียบไม่ได้ทำเพื่อความสวยงามอย่างเดียว แต่ช่วยให้ Docker build context มีขนาดเล็ก แยกความลับระหว่าง Frontend กับ Backend ชัดเจน และทำให้ Vercel (`apps/task-tracker/frontend`) กับ Render (`apps/task-tracker/backend`) แยกกัน Deploy จาก Git repo เดียวได้อย่างอิสระ

## เครื่องมือและแนวคิดหลัก

- **Monorepo (`apps/task-tracker/`):** เก็บ `frontend/`, `backend/`, `nginx/` และ `docker-compose.yml` ไว้ด้วยกัน เพื่อให้การแก้ API และ Frontend อัปเดตพร้อมกันใน PR เดียว
- **การแยกชั้นของ Backend (Layered Architecture):**
  - `config/` — ตัวเชื่อมต่อตอนสตาร์ต (`env.ts`, `prisma.ts`, `redis.ts`, `s3.ts`)
  - `middleware/` — ลอจิกที่ใช้ร่วมกันทุก route (`auth`, `validate`, `error`)
  - `routes/` — กำหนด path และต่อ middleware
  - `controllers/` — รับ-ส่ง HTTP (`req`, `res`, cookies, status code)
  - `services/` — Business logic และคำสั่งฐานข้อมูลล้วน ๆ (เทสต์แยกง่าย)
- **`.env` กับ `.env.example`:** รหัสผ่านและคีย์จริงอยู่ใน `.env` (ห้าม commit) และหน้าตั้งค่าของ Cloud เท่านั้น ส่วน `.env.example` เก็บชื่อตัวแปรและค่าตัวอย่างเพื่อให้รู้ว่าต้องใส่อะไรบ้าง

## ขั้นตอนการลงมือสร้าง

### 1. สำรวจโครงสร้างโฟลเดอร์ที่เตรียมไว้แล้ว

รันคำสั่งนี้จาก Root ของ Repo:

```bash
find apps/task-tracker -maxdepth 3 | sort
```

โครงสร้างหลักแบ่งเป็น 3 ส่วนชัดเจน:

```text
apps/task-tracker/
├── docker-compose.yml     # รันทั้ง 6 คอนเทนเนอร์พร้อมกันในเครื่อง
├── .env.example           # เทมเพลตตัวแปรทั้งหมดสำหรับ Compose
├── nginx/
│   └── nginx.conf         # Reverse Proxy ในเครื่อง (/ และ /api)
├── backend/               # แพ็กเกจ Node/Express/Prisma อิสระ (Render Root Directory)
└── frontend/              # แพ็กเกจ React/Vite/Tailwind อิสระ (Vercel Root Directory)
```

### 2. เติมเทมเพลต `apps/task-tracker/.env.example`

เมื่อเริ่มลงมือทำใน Phase 4 ให้เติมไฟล์นี้ก่อนเพื่อให้ทุกเซอร์วิสใช้ชื่อตัวแปรตรงกัน:

```bash
# apps/task-tracker/.env.example
NODE_ENV=development
PORT=4000

# PostgreSQL (Local Compose vs Neon)
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=task_tracker
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/task_tracker?schema=public
DIRECT_URL=postgresql://postgres:postgres@localhost:5432/task_tracker?schema=public

# Auth & Cookies
JWT_SECRET=replace-with-at-least-32-random-characters
JWT_EXPIRES_IN=7d
COOKIE_NAME=task_tracker_token
COOKIE_DOMAIN=
CORS_ORIGIN=http://localhost:5173

# Redis (Local Compose vs Upstash)
REDIS_URL=redis://localhost:6379

# S3 Object Storage (Local MinIO vs Cloudflare R2)
S3_REGION=auto
S3_ENDPOINT=http://localhost:9000
S3_PUBLIC_ENDPOINT=http://localhost:9000
S3_BUCKET=task-attachments
S3_ACCESS_KEY_ID=minioadmin
S3_SECRET_ACCESS_KEY=minioadmin123
S3_FORCE_PATH_STYLE=true

# Frontend
VITE_API_URL=http://localhost:4000
```

> [!WARNING]
> สังเกตว่าทำไมมีทั้ง `S3_ENDPOINT` และ `S3_PUBLIC_ENDPOINT`: ใน Docker Compose ตัว Backend คุยกับ MinIO ผ่านชื่อ `http://minio:9000` แต่ **เบราว์เซอร์ของผู้ใช้** ที่ต้องอัปโหลดผ่าน Presigned URL ไม่รู้จักชื่อ `minio` — ต้องยิงไปที่ `http://localhost:9000` แทน! (ส่วนตอนขึ้น Cloudflare R2 ทั้งสองค่าจะเหมือนกัน)

### 3. วินัยการ Commit บน Git

ทำ commit เล็ก ๆ ชัดเจนเมื่อจบแต่ละบทด้วยรูปแบบ Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`) และตรวจสอบเสมอว่า `.env` ถูก ignore อยู่:

```bash
git check-ignore -v apps/task-tracker/.env
```

## จุดตรวจสอบก่อนไปต่อ

ยืนยันว่า `.gitignore` ป้องกันไฟล์ `.env` ในโฟลเดอร์ย่อยได้จริง:

```bash
git check-ignore -v apps/task-tracker/backend/.env
```

ผลลัพธ์ที่คาดหวัง: แสดงบรรทัดใน `.gitignore` ที่จับคู่กับ `.env`

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ใส่คีย์ลับไว้ในตัวแปรขึ้นต้นด้วย `VITE_`:** ค่าทุกอย่างที่ขึ้นต้นด้วย `VITE_` จะถูกฝังลงในไฟล์ JavaScript ฝั่งเบราว์เซอร์ตอน build ใครเปิด DevTools ก็เห็นหมด ห้ามใส่ `DATABASE_URL`, `JWT_SECRET` หรือ `S3_SECRET_ACCESS_KEY` ใน `frontend/.env` เด็ดขาด

> [!TIP]
> สุ่มสร้าง `JWT_SECRET` ที่ปลอดภัยได้ในคำสั่งเดียว: `openssl rand -hex 32`

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why keep `frontend/` and `backend/` in a monorepo instead of separate repositories? (ทำไมเก็บ Frontend และ Backend ใน Monorepo เดียวกัน)
"สำหรับโปรเจกต์ Full-Stack ขนาดเล็กถึงกลาง Monorepo ทำให้การแก้ API contract, Prisma schema, `docker-compose.yml` และ CI อัปเดตสอดคล้องกันใน commit เดียว ขณะที่ทั้ง `frontend/` และ `backend/` ยังมี `package.json` และ `Dockerfile` แยกของตัวเอง ทำให้ Vercel และ Render ยังคง Deploy แยกอิสระผ่านการตั้งค่า Root Directory ได้"

### Q: What must you do if a `.env` file is accidentally committed and pushed to GitHub? (ถ้าเผลอ push `.env` ขึ้น GitHub ต้องทำอย่างไร)
"แค่ลบไฟล์ใน commit ถัดไปไม่พอ เพราะความลับยังค้างอยู่ใน Git history ตลอดไป สิ่งแรกที่ต้องทำทันทีคือ **เปลี่ยน/หมุนรหัสผ่านและคีย์ทั้งหมดที่หลุดออกไป (Rotate Secrets)** เช่น DB password, JWT secret, R2 keys แล้วค่อยล้างไฟล์ออกจาก history ด้วย `git filter-repo`"
