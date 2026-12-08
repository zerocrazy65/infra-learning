---
id: "05-02"
module: "05-cloud-and-deployment"
moduleTitle: "เชื่อมต่อ Cloud และ Deploy Production"
order: 16
title: "ดีพลอย Backend Docker Container ขึ้น Render"
subtitle: "ตั้งค่า Render Web Service (Docker), prisma migrate deploy, api.tasks.katapat.dev และ Health Check"
estimatedMinutes: 30
difficulty: "intermediate"
tools: ["Render", "Docker", "DNS CNAME", "Prisma Migrate", "HTTPS"]
checklist:
  - "สร้าง Render Web Service (Docker) ชี้ Root Directory ไปที่ apps/task-tracker/backend"
  - "ตั้งค่า Production Environment Variables ครบทุกตัวรวมถึง COOKIE_DOMAIN=.katapat.dev และ CORS_ORIGIN=https://tasks.katapat.dev"
  - "ตั้ง Health Check Path เป็น /api/health และยืนยันว่า prisma migrate deploy รันอัตโนมัติตอนบูต"
  - "ผูก Custom Domain api.tasks.katapat.dev ผ่าน DNS CNAME และตรวจสอบใบรับรอง HTTPS"
---

## ทำไมเรื่องนี้ถึงสำคัญ

การดีพลอย Docker Container จริงขึ้น Render คือจุดเชื่อมทุกชิ้นส่วนจากโมดูล 01–04 เข้าด้วยกัน: Render จะดึงโค้ดจาก GitHub, สั่ง build Multi-stage `Dockerfile` ของคุณ, ฉีด Production Secrets, รัน `prisma migrate deploy` ก่อนเปิดรับทราฟฟิก, ตรวจ `/api/health` เพื่อสลับทราฟฟิกแบบ Zero-Downtime และออกใบรับรอง HTTPS ให้ `api.tasks.katapat.dev` โดยอัตโนมัติ

## เครื่องมือและแนวคิดหลัก

- **Monorepo Root Directory (`apps/task-tracker/backend`):** บอก Render ให้จำกัดขอบเขตการ build Docker เฉพาะโฟลเดอร์ Backend ไม่ต้องเสียเวลา build ใหม่ตอนคุณแก้ `apps/playbook`
- **Render Health Check Path (`/api/health`):** Render จะรอจน `/api/health` ตอบ HTTP `200` ก่อนค่อยสลับทราฟฟิกจริงมาหาคอนเทนเนอร์ใหม่ ช่วยกันไม่ให้โค้ดที่พังทำ Production ล่ม
- **Custom Subdomain (`api.tasks.katapat.dev`):** อยู่ใต้ Root Domain `katapat.dev` เดียวกับ Vercel (`tasks.katapat.dev`) ทำให้ `COOKIE_DOMAIN=.katapat.dev; SameSite=Lax; Secure; HttpOnly` ใช้งานได้สมบูรณ์ทุกเบราว์เซอร์
- **ข้อจำกัด Free Tier:** RAM 512 MB, 0.1 CPU และหลับหลังไม่มี Traffic 15 นาที (Cold Start ~30–50 วินาที)

## ขั้นตอนการลงมือสร้าง

### 1. สร้าง Render Web Service

1. เข้า [Render Dashboard](https://dashboard.render.com) → **New + → Web Service**
2. เชื่อมต่อ GitHub Repo (`infra-learning`)
3. ตั้งค่าบริการดังนี้:
   - **Name:** `task-tracker-api`
   - **Region:** Singapore *(ให้ตรงกับ Neon & Upstash)*
   - **Branch:** `main`
   - **Root Directory:** `apps/task-tracker/backend`
   - **Runtime:** `Docker`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/api/health`

### 2. ตั้งค่า Production Environment Variables

เพิ่มตัวแปรชุดนี้ในหน้า Render → **Environment**:

```bash
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://...pooler.neon.tech/neondb?sslmode=require
DIRECT_URL=postgresql://...neon.tech/neondb?sslmode=require
JWT_SECRET=<ค่าที่ได้จาก openssl rand -hex 32>
JWT_EXPIRES_IN=7d
COOKIE_NAME=task_tracker_token
COOKIE_DOMAIN=.katapat.dev
CORS_ORIGIN=https://tasks.katapat.dev
REDIS_URL=rediss://default:<password>@<host>.upstash.io:6379
S3_REGION=auto
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_PUBLIC_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_BUCKET=task-attachments
S3_ACCESS_KEY_ID=<r2-access-key>
S3_SECRET_ACCESS_KEY=<r2-secret-key>
S3_FORCE_PATH_STYLE=false
```

### 3. ผูก Custom Domain (`api.tasks.katapat.dev`)

1. ไปที่ Render → **Settings → Custom Domains** → กด **Add Custom Domain** → พิมพ์ `api.tasks.katapat.dev`
2. Render จะให้ชื่อปลายทางมา (เช่น `task-tracker-api.onrender.com`)
3. เปิด DNS Manager ของ `katapat.dev` (เช่น Cloudflare DNS) แล้วเพิ่มเรคอร์ด **CNAME**:
   - **Type:** `CNAME`
   - **Name:** `api.tasks`
   - **Target:** `<your-service>.onrender.com`
   - **Proxy status (ถ้าใช้ Cloudflare DNS):** ตั้งเป็น **DNS only (เมฆสีเทา)** ก่อนเพื่อให้ Render ออกใบรับรอง Let's Encrypt TLS ได้สำเร็จ
4. กด **Verify** ใน Render แล้วรอ 1–3 นาทีจนสถานะ TLS เป็น Verified

## จุดตรวจสอบก่อนไปต่อ

ทดสอบยิง HTTPS ตรงจาก Terminal:

```bash
curl -i https://api.tasks.katapat.dev/api/health
```

ผลลัพธ์ที่คาดหวัง: `HTTP/2 200`, TLS ถูกต้อง และ JSON `{"status":"ok","db":"ok","redis":"ok",...}`

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **`prisma` CLI หาไม่เจอตอน Render สตาร์ต:** ตรวจใน `backend/package.json` ว่ามี `"prisma"` อยู่ใน `"dependencies"` (ไม่ใช่แค่ `devDependencies`) เพื่อให้ `npm ci --omit=dev` ยังคงคำสั่ง `prisma migrate deploy` ไว้ใช้งาน

> [!WARNING]
> **Render ตั้งค่าพอร์ตเริ่มต้นเป็น `10000`:** หากไม่ได้กำหนด `PORT=4000` ใน Environment Variables ของ Render แอปจะฟังคนละพอร์ตกับ `EXPOSE 4000` และ `HEALTHCHECK` ใน Dockerfile ควรกำหนด `PORT=4000` ให้ชัดเจนเสมอ

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: How does Render perform zero-downtime deployments using `/api/health`? (Render ทำ Zero-Downtime Deploy ด้วย `/api/health` ยังไง)
"เมื่อมี commit ใหม่ Render จะคงคอนเทนเนอร์เก่ารับทราฟฟิกไว้ก่อน ระหว่างที่ build image ใหม่ สตาร์ตคอนเทนเนอร์ใหม่ รัน `prisma migrate deploy` และยิงเช็ก `GET /api/health` จนกว่าจะได้ `200 OK` (ยืนยันว่า Express และ PostgreSQL พร้อมจริง) แล้วค่อยสลับ Load Balancer มาหาตัวใหม่ทันที พร้อมส่ง `SIGTERM` ให้ตัวเก่าเคลียร์งานค้างแล้วปิดตัว"

### Q: Why should database migrations be backward-compatible during zero-downtime deployments? (ทำไม Migration ควรรองรับโค้ดเวอร์ชันเก่าด้วยระหว่าง Zero-Downtime Deploy)
"ในช่วงรอยต่อสั้น ๆ ที่คอนเทนเนอร์ใหม่รัน `prisma migrate deploy` ขณะที่คอนเทนเนอร์เก่ายังรับทราฟฟิกอยู่ ถ้าลบหรือเปลี่ยนชื่อคอลัมน์ทันทีจะทำให้คอนเทนเนอร์เก่าพัง วิธีที่ปลอดภัยคือรูปแบบ Expand-and-Contract (เพิ่มคอลัมน์แบบ nullable ก่อน → ดีพลอยโค้ด → ย้ายข้อมูล → ค่อยลบคอลัมน์เก่าในรอบถัดไป)"
