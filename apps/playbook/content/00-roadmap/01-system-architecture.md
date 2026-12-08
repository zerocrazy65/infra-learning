---
id: "00-01"
module: "00-roadmap"
moduleTitle: "ภาพรวมและสถาปัตยกรรมระบบ"
order: 1
title: "สถาปัตยกรรมระบบและแผน Free-Tier ทั้งหมด"
subtitle: "เข้าใจการเชื่อม Local Docker Parity เข้ากับ Free-Tier Cloud และโดเมน *.katapat.dev"
estimatedMinutes: 25
difficulty: "beginner"
tools: ["Docker", "Nginx", "Vercel", "Render", "Neon", "Upstash", "Cloudflare R2"]
diagram: "system-topology"
checklist:
  - "ไล่เส้นทาง HTTP Request ในโหมด Local Docker Compose ได้ครบ (Browser -> Nginx -> Frontend/Backend -> Data)"
  - "ไล่เส้นทาง HTTP Request บน Production ได้ครบ (tasks.katapat.dev -> api.tasks.katapat.dev -> Neon/Upstash/R2)"
  - "เข้าใจว่าทำไมในเครื่องใช้ Nginx Reverse Proxy แต่บน Production ใช้ Managed Cloud Edge"
  - "เข้าใจข้อจำกัด Free-Tier (Render RAM 512MB / Cold Start และเงื่อนไขบัตรของ R2 + ทางเลือก Supabase Storage)"
---

## ทำไมเรื่องนี้ถึงสำคัญ

โปรเจกต์พอร์ตโฟลิโอของ Junior Developer ส่วนใหญ่มักจบแค่การรัน `npm run dev` บน `localhost` แต่สิ่งที่ผู้สัมภาษณ์ตำแหน่ง **Junior Full-Stack Developer** มองหาจริง ๆ คือคนที่เข้าใจว่า **Request วิ่งผ่านเครือข่ายยังไง, State ถูกแยกออกจาก Container ยังไง, Secrets ถูกเก็บให้ปลอดภัยยังไง และทำไม Production ถึงทำงานต่างจากเครื่องเรา**

ในคู่มือนี้ คุณจะได้สร้าง **Personal Task & File Tracker** (`apps/task-tracker`) ด้วยโค้ดชุดเดียวที่รันได้สมบูรณ์ใน 2 สภาพแวดล้อม:

1. **โหมด Local Parity (Docker Compose):** รันครบทั้ง 6 คอนเทนเนอร์ (`nginx`, `frontend`, `backend`, `postgres`, `redis`, `minio`) แบบออฟไลน์ในเครื่อง ผ่านประตู Nginx Reverse Proxy เดียวที่ `http://localhost`
2. **โหมด Production Cloud (Free-Tier 100% + `*.katapat.dev`):** นำ **โค้ดชุดเดียวกันเป๊ะ** ขึ้น **Vercel** (`tasks.katapat.dev`) และ **Render** (`api.tasks.katapat.dev`) ต่อเข้ากับ **Neon** (PostgreSQL), **Upstash** (Redis) และ **Cloudflare R2** (Object Storage) โดยสลับทั้งหมด **ผ่านตัวแปร `.env` อย่างเดียว**

> [!TIP]
> การออกแบบให้ Database, Cache และ Object Storage สลับเปลี่ยนผ่าน `.env` ได้โดยไม่ต้องแก้โค้ดคือหลักข้อที่ 4 ของ **12-Factor App** — พูดประเด็นนี้ในห้องสัมภาษณ์เมื่อไหร่ได้คะแนนความเป็นมืออาชีพทันที

## เครื่องมือและแนวคิดหลัก

| ชั้นการทำงาน (Layer) | Local (Docker Compose) | Production (Free Tier) | หน้าที่หลัก |
|---|---|---|---|
| **Edge / Gateway** | Nginx (`:80`) | Vercel Edge + Render Proxy (TLS) | รับ Request, เสิร์ฟ Static, จัดการ HTTPS |
| **Frontend** | React + Vite build ใน Nginx container | Vercel (`tasks.katapat.dev`) | หน้าเว็บ Single-Page Application (SPA) |
| **Backend API** | Node.js + Express + TS + Prisma (`:4000`) | Render Docker (`api.tasks.katapat.dev`) | Stateless REST API, JWT Cookie, ออก Presigned URL |
| **Relational DB** | PostgreSQL 16 container (`:5432`) | Neon Serverless PostgreSQL | เก็บข้อมูลหลัก `User`, `Task`, `Attachment` |
| **Cache** | Redis 7 container (`:6379`) | Upstash Redis (TLS) | Cache-Aside (`60s` TTL) พร้อม fallback อัตโนมัติ |
| **Object Storage** | MinIO (`:9000` / `:9001`) | Cloudflare R2 *(หรือ Supabase Storage S3)* | Private Bucket เก็บรูป/PDF ผ่าน Presigned URL |
| **CI/CD** | รัน `vitest` และ `docker build` ในเครื่อง | GitHub Actions | ตรวจ typecheck, test และ build Dockerfile อัตโนมัติ |

### การตัดสินใจด้านสถาปัตยกรรมที่ยึดตรงกันทั้ง 20 บท

- **Authentication (`HttpOnly` Cookie):** เก็บ JWT ไว้ใน `HttpOnly; Secure; SameSite=Lax` cookie แทน `localStorage` เพื่อกัน XSS ขโมย token และเพราะคุณมีโดเมน **`*.katapat.dev`** อยู่แล้ว การจับคู่ `tasks.katapat.dev` กับ `api.tasks.katapat.dev` ภายใต้ `Domain=.katapat.dev` ทำให้เบราว์เซอร์มองเป็น Same-Site ไม่โดนบล็อก Third-party Cookie
- **อัปโหลดไฟล์ตรงด้วย Presigned URLs:** ไฟล์รูป/PDF ไม่วิ่งผ่าน RAM ของ Express เลย — Express แค่เซ็น URL ชั่วคราวให้เบราว์เซอร์ `PUT` ตรงเข้า MinIO/R2 ช่วยปกป้องขีดจำกัด RAM 512 MB ของ Render
- **Stateless Containers:** คอนเทนเนอร์ไม่เก็บไฟล์หรือข้อมูลถาวรไว้ในตัว ลบทิ้งสร้างใหม่เมื่อไหร่ข้อมูลก็ไม่หาย

```mermaid
flowchart LR
  Browser["Browser (tasks.katapat.dev)"]
  Vercel["Vercel Edge (React SPA)"]
  Render["Render Docker (Express API)"]
  Neon["Neon PostgreSQL"]
  Upstash["Upstash Redis"]
  R2["Cloudflare R2 (Private Bucket)"]

  Browser -->|HTTPS GET /| Vercel
  Browser -->|HTTPS /api/* + HttpOnly Cookie| Render
  Browser -->|Direct Presigned PUT/GET| R2
  Render --> Neon
  Render -.->|Optional Cache| Upstash
  Render -->|Sign URLs via AWS SDK| R2
```

## ขั้นตอนการลงมือสร้าง

เดินตามแผน 7 โมดูลนี้ตามลำดับ ทุกบทเชื่อมตรงกับไฟล์ใน `apps/task-tracker/`:

1. **โมดูล 00 — ภาพรวมและการเตรียมเครื่อง:** เช็กเครื่องมือ, สมัคร Free-Tier และเข้าใจโครง Monorepo
2. **โมดูล 01 — Local Backend:** สร้าง Express + TypeScript, Zod fail-fast config, Prisma schema, `HttpOnly` Cookie Auth, Task CRUD และ Vitest + Supertest
3. **โมดูล 02 — Local Frontend:** สร้าง React + Vite + Tailwind ใช้ `credentials: 'include'`, Protected Routes, UI แนบไฟล์ และแจ้งเตือน Render Cold Start
4. **โมดูล 03 — Storage & Caching:** เชื่อม `@aws-sdk/client-s3` Presigned PUT/GET กับ MinIO และทำ Redis Cache-Aside พร้อมระบบ fallback
5. **โมดูล 04 — Containers & Nginx:** เขียน Multi-stage non-root Dockerfiles, ตั้งค่า Nginx Reverse Proxy และรันครบ 6 คอนเทนเนอร์ด้วย `docker-compose.yml`
6. **โมดูล 05 — Cloud & Deployment:** ตั้งค่า Neon, Upstash, R2; ดีพลอย Backend บน Render (`api.tasks.katapat.dev`) และ Frontend บน Vercel (`tasks.katapat.dev`)
7. **โมดูล 06 — CI/CD & เตรียมสัมภาษณ์:** เปิด GitHub Actions CI, ไล่เช็ก Production Smoke Test, เขียน `README.md` และซ้อมตอบคำถามสัมภาษณ์แบบ 60 วินาที

## จุดตรวจสอบก่อนไปต่อ

ก่อนข้ามไปบท `00-02` ลองตอบ 3 ข้อนี้ปากเปล่าให้คล่องโดยไม่ย้อนกลับไปดู:

1. ส่วนไหนของระบบที่เก็บ **Persistent State** จริง ๆ? *(คำตอบ: PostgreSQL เก็บข้อมูลตาราง, Object Storage เก็บไฟล์จริง ส่วน Redis เป็นแค่ Cache ชั่วคราว)*
2. ทำไมใน Local Docker Compose ถึงต้องมี Nginx พอร์ต `80` แต่ตอนขึ้น Cloud ไม่ได้เอา `nginx.conf` ไปรัน? *(คำตอบ: ในเครื่อง Nginx รวม `/` กับ `/api` เป็น Origin เดียวเพื่อฝึก Reverse Proxy ส่วนบน Cloud มี Vercel Edge กับ Render Ingress ทำหน้าที่นี้อยู่แล้ว)*
3. ทำไมการมีโดเมน `*.katapat.dev` ช่วยให้ `HttpOnly` Cookie ทำงานราบรื่นกว่า `*.vercel.app` + `*.onrender.com`? *(คำตอบ: อยู่ภายใต้ Root Domain เดียวกัน ทำให้เบราว์เซอร์ถือเป็น Same-Site ใช้ `SameSite=Lax` ได้โดยไม่ติดการบล็อก Third-party Cookie)*

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **Cloudflare R2 บังคับผูกบัตรเครดิต** แม้ Free Tier จะให้พื้นที่ฟรี 10 GB และไม่คิดค่า Egress เลยก็ตาม หากไม่อยากผูกบัตร ในบท `05-01` มีทางเลือกสำรองด้วย **Supabase Storage (S3 Protocol)** ที่ไม่ต้องผูกบัตรและไม่ต้องแก้โค้ดแม้แต่บรรทัดเดียว

> [!WARNING]
> **Render Free Tier จะหลับ (Spin Down) หลังไม่มี Traffic 15 นาที** ทำให้ Request แรกช้า ~30–50 วินาที (Cold Start) จึงต้องมี `GET /api/health` และทำสถานะกำลังปลุกเซิร์ฟเวอร์ฝั่ง React ให้ชัดเจน

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Walk me through the architecture of your Personal Task & File Tracker. (ช่วยอธิบายภาพรวมสถาปัตยกรรมของโปรเจกต์นี้)
ตอบไล่จาก Browser ออกไปถึงฐานข้อมูลใน 45 วินาที: "โปรเจกต์นี้เป็น Stateless Full-Stack TypeScript App โดย Frontend (React/Vite) อยู่บน Vercel ที่ `tasks.katapat.dev` และ Backend (Express/Prisma Docker) อยู่บน Render ที่ `api.tasks.katapat.dev` ระบบยืนยันตัวตนใช้ JWT ใน `HttpOnly; SameSite=Lax` Cookie ภายใต้ `Domain=.katapat.dev` ข้อมูลหลักเก็บใน Neon PostgreSQL, ใช้ Upstash Redis ทำ Cache-Aside (TTL 60 วิ) ที่มี fallback กลับ DB อัตโนมัติ และอัปโหลดรูป/PDF ตรงจากเบราว์เซอร์เข้า Private Cloudflare R2 ผ่าน S3 Presigned URL เพื่อไม่ให้ไฟล์กิน RAM ของเซิร์ฟเวอร์ ส่วนตอนพัฒนาในเครื่องรันครบ 6 คอนเทนเนอร์ผ่าน Docker Compose และ Nginx Reverse Proxy โดยมี MinIO จำลอง S3"

### Q: Why run Postgres, Redis, and MinIO locally in Docker instead of connecting straight to cloud services? (ทำไมต้องรัน DB/Redis/MinIO ใน Docker แทนที่จะต่อ Cloud ตรงเลย)
"การทำ Local Docker Parity ช่วยให้พัฒนาแบบออฟไลน์ได้เร็ว ล้างข้อมูลทดสอบได้สะอาด ไม่เสี่ยงเผลอแก้ข้อมูล Production และที่สำคัญคือพิสูจน์ว่าโค้ดของเราแยกขาดจาก Infrastructure (12-Factor App) สลับไปใช้ Neon/Upstash/R2 ได้แค่เปลี่ยน `.env` โดยไม่ผูกติดผู้ให้บริการเจ้าใดเจ้าหนึ่ง"
