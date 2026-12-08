---
id: "06-02"
module: "06-cicd-and-interviews"
moduleTitle: "CI/CD และเตรียมสัมภาษณ์"
order: 19
title: "ตรวจความพร้อม Production และเขียน Portfolio README"
subtitle: "Smoke Test ครบวงจร, Security Audit และโครงสร้าง README.md ที่ดึงดูดผู้สัมภาษณ์"
estimatedMinutes: 25
difficulty: "beginner"
tools: ["Security Audit", "Smoke Testing", "README.md", "Mermaid"]
checklist:
  - "รัน Production Smoke Test ครบทุกฟีเจอร์ (Auth, CRUD, R2 Upload, Redis Cache, /api/health)"
  - "ทำ Security & Secrets Audit (ไม่มี .env หลุดเข้า Git, Container เป็น Non-Root, Bucket Private)"
  - "เขียน apps/task-tracker/README.md พร้อมลิงก์จริง แผนภาพสถาปัตยกรรม และเหตุผลเชิงวิศวกรรม"
  - "ตรวจสอบว่า GitHub Actions CI บน main ขึ้นสีเขียวสมบูรณ์"
---

## ทำไมเรื่องนี้ถึงสำคัญ

Recruiter หรือ Engineering Manager มักใช้เวลาเพียง **60–90 วินาที** ในการสแกน GitHub Repository ก่อนตัดสินใจเรียกสัมภาษณ์ `README.md` ที่มีแผนภาพสถาปัตยกรรมคมชัด, ลิงก์ใช้งานจริง (`https://tasks.katapat.dev`), คำสั่งรัน Docker Compose ในบรรทัดเดียว และหัวข้อ **"Engineering Trade-offs & Free-Tier Decisions"** จะทำให้พอร์ตโฟลิโอของคุณโดดเด่นกว่าโปรเจกต์ตาม Tutorial ทั่วไปทันที

## เครื่องมือและแนวคิดหลัก

- **Production Smoke Test:** ทดสอบทุกจุดเชื่อมต่อจริงพร้อมกัน (DNS + TLS + Cookie + Neon + Upstash + R2 + Render + Vercel)
- **Security Hygiene Audit:** เช็กความปลอดภัยพื้นฐาน (ไม่มี `.env` ใน Git, Private Bucket, IDOR ownership check, `HttpOnly` Cookie, `helmet`, rate limit, Non-Root Docker user)
- **สูตร Portfolio README:** แอปทำอะไร → ลิงก์ Demo จริง → แผนภาพ Architecture → จุดเด่นด้าน Infra (อธิบาย *ทำไม*) → รันในเครื่องด้วย 1 คำสั่ง → Testing & CI

## ขั้นตอนการลงมือสร้าง

### 1. ไล่เช็ก Production Smoke Test บน `https://tasks.katapat.dev`

1. **Cold Start UX:** ลองเปิดหลังปล่อยว่างเกิน 15 นาที → ยืนยันว่าแบนเนอร์กำลังปลุกเซิร์ฟเวอร์แสดงชัดเจนแล้วโหลดข้อมูลต่อได้
2. **Auth & Cookie:** สมัครสมาชิก → เช็ก DevTools Cookies (`HttpOnly=✓`, `Secure=✓`, `SameSite=Lax`, `Domain=.katapat.dev`) → Refresh → Logout → เช็กว่า `/api/auth/me` ตอบ `401`
3. **Task CRUD + Pagination:** สร้าง 3 งาน กรองด้วย `IN_PROGRESS` แก้ไข priority รีเฟรช → ข้อมูลอยู่ครบใน Neon
4. **Redis Cache-Aside:** เช็ก `X-Cache: MISS` → `X-Cache: HIT` เมื่อยิง `GET /api/tasks` ซ้ำ แล้วลองสร้างงานใหม่เพื่อยืนยันว่า Cache ถูก Invalidate (`MISS` พร้อมข้อมูลล่าสุด)
5. **Private S3 Presigned Uploads:** อัปโหลด `.png` และ `.pdf` (เช็กว่ายิง `PUT` ตรงเข้า R2), ทดสอบไฟล์เกิน `5 MB` (ต้องถูกปฏิเสธ), ดาวน์โหลดด้วย Presigned `GET`, กดลบไฟล์แนบ (หายทั้งใน R2 และ DB)
6. **Health Endpoint:** `curl https://api.tasks.katapat.dev/api/health` → `200 OK` พร้อม `"db":"ok","redis":"ok"`

### 2. รัน Security & Repo Audit

```bash
# ยืนยันว่าไม่มีไฟล์ .env จริงถูก track ใน Git
git ls-files | grep -E '(^|/)\.env($|\.)' | grep -v '\.example$'

# ยืนยันว่า Docker Container รันด้วย Non-Root User
docker run --rm --entrypoint id task-tracker-backend
```

ผลลัพธ์ที่คาดหวัง: คำสั่งแรกไม่แสดงผลลัพธ์เลย และคำสั่งสองแสดง `uid=1000(node)`

### 3. เขียน `apps/task-tracker/README.md`

```markdown
# Personal Task & File Tracker

Full-Stack Portfolio Project ที่ออกแบบมาเพื่อพิสูจน์ทักษะ **Docker, Nginx Reverse Proxy, S3 Presigned URLs, Redis Caching, Cloud Deployment และ CI/CD** บนโครงสร้าง Free-Tier 100%

- **Live App:** https://tasks.katapat.dev
- **API Health:** https://api.tasks.katapat.dev/api/health

## Architecture
*(ใส่ Mermaid Diagram จากบท 00-01 แสดง Vercel -> Render -> Neon / Upstash / Cloudflare R2)*

## Key Infrastructure Highlights
- **HttpOnly Same-Site Cookies:** แชร์ Session อย่างปลอดภัยระหว่าง `tasks.katapat.dev` และ `api.tasks.katapat.dev` (`Domain=.katapat.dev; SameSite=Lax; Secure`)
- **Direct-to-R2 Presigned Uploads:** Private Bucket จำกัดไฟล์ 5 MB (Image/PDF) โดยไฟล์ไม่วิ่งผ่าน RAM ของ Express
- **Resilient Cache-Aside Redis:** แคช `GET /api/tasks` 60 วินาที ล้างแคชด้วย `SCAN` และ fallback กลับ PostgreSQL อัตโนมัติหาก Redis ล่ม
- **Local Production Parity:** รันครบ 6 คอนเทนเนอร์ด้วย `docker compose up --build` (`nginx`, `frontend`, `backend`, `postgres`, `redis`, `minio`) สลับขึ้น Cloud ผ่าน `.env` อย่างเดียว
- **Multi-Stage Non-Root Dockerfiles + GitHub Actions CI:** ตรวจ `tsc --noEmit`, Vitest และ `docker build` อัตโนมัติทุก Push

## Run Locally (Full 6-Container Stack)
```bash
cp .env.example .env
docker compose up --build
# เปิด http://localhost
```
```

## จุดตรวจสอบก่อนไปต่อ

ลองเปิด `https://tasks.katapat.dev` จากมือถือด้วย **4G/5G (ไม่ใช้ Wi-Fi เครื่องเดียวกับที่พัฒนา)** แล้วลองสมัคร สร้างงาน อัปโหลดรูปจากมือถือ และเปิดดูไฟล์ให้สำเร็จครบขั้นตอน

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **บัญชี Demo ใช้งานไม่ได้หลังรีเซ็ตฐานข้อมูล:** ควรมีบัญชี Demo ที่พร้อมใช้งานเสมอ (หรือทำให้หน้าสมัครสมาชิกกรอกง่ายใน 1 ขั้นตอน) เพื่อให้ผู้สัมภาษณ์ที่กดเข้ามาลองเล่นไม่สะดุด

> [!TIP]
> ปักหมุด `infra-learning` ไว้บนหน้าโปรไฟล์ GitHub และติด Topics: `docker`, `nginx`, `postgresql`, `prisma`, `redis`, `cloudflare-r2`, `github-actions`, `typescript`

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: If this app suddenly grew to 10,000 daily active users, what would bottleneck first and how would you scale it? (ถ้าผู้ใช้พุ่งเป็น 10,000 คน/วัน อะไรจะคอขวดก่อนและจะสเกลยังไง)
"ด่านแรกที่ชนเพดานคือ Render Free Tier (RAM 512 MB, 0.1 CPU, หลับหลัง 15 นาที) และโควตา Upstash 10,000 คำสั่ง/วัน ซึ่งเราอัปเกรดเป็น Always-on instance และขยายหลายเครื่องในแนวนอน (Horizontal Scaling) ได้ทันทีเพราะ Express API ของเราเป็น **Stateless 100%** (ใช้ JWT Cookie + External DB/Redis/R2) ส่วน Neon Pooled Connection และ Cloudflare R2 ที่ไม่คิดค่า Egress รองรับโหลดขยายตัวต่อได้สบายเพราะไฟล์ไม่ผ่าน API Server"

### Q: What observability or monitoring would you add next for production? (ถ้าจะเพิ่มระบบ Monitoring ในขั้นถัดไปจะใส่อะไร)
"ตอนนี้เรามี Structured JSON logs (`pino`) และ `/api/health` อยู่แล้ว ขั้นต่อไปผมจะเพิ่ม Uptime Monitor (เช่น Better Stack / UptimeRobot) ยิงเช็ก `/api/health`, เพิ่ม Sentry ดักจับ Error ทั้ง Frontend/Backend และเพิ่ม OpenTelemetry เพื่อวัดเวลาคิวรีช้าของ Prisma กับ Redis"
