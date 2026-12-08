---
id: "05-01"
module: "05-cloud-and-deployment"
moduleTitle: "เชื่อมต่อ Cloud และ Deploy Production"
order: 15
title: "ตั้งค่าบริการฐานข้อมูลบนคลาวด์ (Neon, Upstash, Cloudflare R2)"
subtitle: "สลับ Postgres, Redis และ MinIO ในเครื่องไปเป็น Free-Tier Cloud ผ่าน .env โดยไม่แก้โค้ด"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["Neon", "Upstash", "Cloudflare R2", "Supabase Storage", "TLS"]
checklist:
  - "สร้างโปรเจกต์ Neon PostgreSQL และคัดลอกทั้ง Pooled URL (DATABASE_URL) และ Direct URL (DIRECT_URL)"
  - "สร้างฐานข้อมูล Upstash Redis และคัดลอก TLS URL (rediss://)"
  - "สร้าง Private Bucket บน Cloudflare R2, API Token เฉพาะ Bucket และตั้ง CORS Policy (หรือใช้ทางเลือก Supabase Storage S3)"
  - "ทดสอบรัน Backend ในเครื่องต่อตรงเข้าบริการคลาวด์ทั้ง 3 ตัวผ่านการเปลี่ยน .env อย่างเดียว"
---

## ทำไมเรื่องนี้ถึงสำคัญ

นี่คือช่วงเวลาที่เห็นผลลัพธ์ของการออกแบบ Local Parity ชัดเจนที่สุด: คุณกำลังจะสลับโครงสร้างพื้นฐานหลังบ้าน **ทั้ง 3 ตัว** (PostgreSQL, Redis, MinIO) ไปเป็นบริการคลาวด์ระดับ Production (Neon, Upstash, Cloudflare R2) โดย **ไม่ต้องแก้โค้ดแอปแม้แต่บรรทัดเดียว** — เปลี่ยนแค่ตัวแปรใน `.env` เท่านั้น!

## เครื่องมือและแนวคิดหลัก

- **Neon PostgreSQL (Pooled vs Direct):**
  - **Pooled URL** (ชื่อโฮสต์มี `-pooler`): ใส่ใน `DATABASE_URL` สำหรับ query ตอนรันจริง
  - **Direct URL** (ไม่มี `-pooler`): ใส่ใน `DIRECT_URL` สำหรับ `prisma migrate deploy`
- **Upstash Redis (`rediss://`):** สังเกตตัว `s` สองตัวใน `rediss://` — บังคับเข้ารหัส TLS ระหว่าง Render กับ Upstash
- **Cloudflare R2 (Private Bucket + CORS):**
  - เพราะเบราว์เซอร์ยิง Presigned `PUT` ตรงเข้า R2 จึงต้องตั้ง **Bucket CORS Policy** อนุญาต `PUT` และ `GET` จาก `https://tasks.katapat.dev` (และ `http://localhost:5173` ตอนทดสอบ)
  - **ทางเลือกไม่ผูกบัตร (Supabase Storage S3):** หากไม่ต้องการผูกบัตรกับ Cloudflare ให้สร้างโปรเจกต์ฟรีบน Supabase → Storage → สร้าง Private Bucket ชื่อ `task-attachments` → Settings → Storage → สร้าง S3 Access Key & Secret Key → ตั้ง `S3_ENDPOINT=https://<project-ref>.supabase.co/storage/v1/s3`, `S3_REGION=<region>`, `S3_FORCE_PATH_STYLE=true` ใช้งานแทน R2 ได้ทันทีโดยไม่ต้องแก้โค้ด!

## ขั้นตอนการลงมือสร้าง

### 1. ตั้งค่า Neon PostgreSQL

1. เข้า [Neon Console](https://console.neon.tech) → **New Project** (ชื่อ `task-tracker`, เลือก Region ใกล้กับ Render เช่น Singapore `ap-southeast-1`)
2. คัดลอก **Pooled connection string** (`?sslmode=require`) → เก็บไว้เป็น `DATABASE_URL`
3. ปิดสวิตช์ "Connection pooling" แล้วคัดลอก **Direct connection string** → เก็บไว้เป็น `DIRECT_URL`

### 2. ตั้งค่า Upstash Redis

1. เข้า [Upstash Console](https://console.upstash.com) → **Create Database** (เลือก Region เดียวกับ Render และเปิด TLS)
2. ไปที่ **Connect → Node (ioredis)** คัดลอก URL รูปแบบ `rediss://default:<password>@<endpoint>.upstash.io:6379` → เก็บไว้เป็น `REDIS_URL`

### 3. ตั้งค่า Cloudflare R2 (ตัวเลือกหลัก)

1. เข้า **Cloudflare Dashboard → R2 Object Storage → Create bucket** ชื่อ `task-attachments` (คง **Public Access: Disabled** ไว้)
2. ไปที่ **R2 → Manage R2 API Tokens → Create API Token**:
   - Permission: **Object Read & Write**
   - Specify bucket: เลือกเฉพาะ **`task-attachments`** *(หลัก Principle of Least Privilege!)*
   - คัดลอก **Access Key ID**, **Secret Access Key** และ **S3 API Endpoint** (`https://<account-id>.r2.cloudflarestorage.com`)
3. เข้า `task-attachments` → **Settings → CORS Policy** แล้ววางคอนฟิกนี้:

```json
[
  {
    "AllowedOrigins": [
      "https://tasks.katapat.dev",
      "http://localhost:5173"
    ],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

### 4. ทดสอบ Smoke Test จาก Backend ในเครื่อง

ลองนำค่า Neon, Upstash และ R2 มาใส่ใน `apps/task-tracker/backend/.env` (ตั้ง `S3_FORCE_PATH_STYLE=false` และให้ `S3_PUBLIC_ENDPOINT` เท่ากับ `S3_ENDPOINT` สำหรับ R2):

```bash
cd apps/task-tracker/backend
npx prisma migrate deploy
npm run dev
```

ทดสอบยิง `curl http://localhost:4000/api/health` และลองอัปโหลดไฟล์จาก `http://localhost:5173`

## จุดตรวจสอบก่อนไปต่อ

ยืนยันว่าบริการคลาวด์ทั้ง 3 ตัวทำงานเชื่อมต่อกันสมบูรณ์:
1. `GET /api/health` ตอบ `{"status":"ok","db":"ok","redis":"ok"}`
2. หน้า Neon Console → Tables แสดงตาราง `User`, `Task`, `Attachment` ครบ
3. หน้า Upstash Console → Data Browser เห็นคีย์ `tasks:<userId>:<hash>` หลังเรียก `GET /api/tasks`
4. หน้า Cloudflare R2 Bucket เห็นไฟล์ที่อัปโหลดอยู่ใต้ `users/...`

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ยิง Presigned PUT ไป R2 แล้วติด CORS (`No 'Access-Control-Allow-Origin'`):** CORS ของ Express ไม่ได้คุมการอัปโหลดตรงเข้า R2! ต้องใส่ Origin ของ Frontend (`https://tasks.katapat.dev`) ลงใน **R2 Bucket CORS Policy** พร้อม `AllowedMethods: ["PUT", "GET", "HEAD"]` และ `AllowedHeaders: ["Content-Type"]`

> [!WARNING]
> **ความหน่วงจากการเลือก Region คนละทวีป:** หาก Render อยู่ US-West แต่ Neon/Upstash อยู่ Singapore จะเพิ่มความหน่วง ~180 ms **ต่อ 1 query** ควรเลือก Region เดียวกัน (เช่น Singapore) ให้ครบทุกบริการที่เลือกได้

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why scope your R2 API token to a single bucket with Object Read & Write instead of Account Admin? (ทำไมต้องจำกัดสิทธิ์ R2 Token แค่ 1 Bucket)
"เป็นการปฏิบัติตามหลัก **Principle of Least Privilege (สิทธิ์น้อยที่สุดที่จำเป็น)** หากตัวแปร env ของ Backend รั่วไหล ผู้โจมตีจะไม่สามารถเข้าถึง Bucket อื่นหรือแก้ตั้งค่า DNS ของ Cloudflare ได้ ขอบเขตความเสียหายจะถูกจำกัดอยู่แค่ `task-attachments` เท่านั้น"

### Q: Why co-locate Render, Neon, and Upstash in the same cloud region? (ทำไมต้องเลือก Cloud Region เดียวกันสำหรับ API, DB และ Cache)
"API 1 เส้นมักต้องวิ่งไปกลับหา Redis และ PostgreSQL หลายครั้ง การวาง Compute, Database และ Cache ไว้ใน Region เดียวกัน (เช่น Singapore) ช่วยคุม network latency ให้อยู่ในหลักมิลลิวินาที แทนที่จะเสียเวลาวิ่งข้ามทวีปหลายร้อยมิลลิวินาทีต่อคำขอ"
