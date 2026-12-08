---
id: "06-03"
module: "06-cicd-and-interviews"
moduleTitle: "CI/CD และเตรียมสัมภาษณ์"
order: 20
title: "คลังซ้อมตอบคำถามสัมภาษณ์ Junior Full-Stack Infra & DevOps"
subtitle: "แนวทางตอบแบบกระชับใน 60 วินาที ครบทุกหัวข้อ Docker, Nginx, Auth, S3, Redis, Cloud และ CI/CD"
estimatedMinutes: 35
difficulty: "advanced"
tools: ["System Design", "Docker", "Nginx", "PostgreSQL", "Redis", "S3/R2", "CI/CD"]
checklist:
  - "ฝึกเล่าภาพรวมสถาปัตยกรรมทั้งระบบให้จบภายใน 60 วินาทีโดยไม่ดูโพย"
  - "ซ้อมตอบคำถามหมวด Docker, Nginx และ Networking ด้วยโครงสร้าง ปัญหา -> วิธีแก้ -> Trade-off"
  - "ซ้อมตอบคำถามหมวด HttpOnly Cookie/CORS, Presigned URL, Redis Cache-Aside และ CI/CD"
  - "เตรียมเรื่องเล่าจริงตอนแก้บั๊ก 2 เรื่องที่เจอระหว่างลงมือสร้าง apps/task-tracker"
---

## ทำไมเรื่องนี้ถึงสำคัญ

การสร้างระบบเป็นแค่ครึ่งทาง อีกครึ่งหนึ่งที่ทำให้ได้งานคือ **การอธิบายเหตุผล ("ทำไมต้องออกแบบแบบนี้") ให้กระชับ ชัดเจน และตรงประเด็นภายใต้แรงกดดันในห้องสัมภาษณ์** ให้ใช้โครงสร้างตอบแบบ 3 ท่อนนี้กับทุกคำถาม:
1. **ตอบตรงประเด็น (1 ประโยค):** สรุปนิยามหรือหลักการให้ชัดก่อน
2. **เชื่อมเข้าโปรเจกต์จริง (2 ประโยค):** ยกตัวอย่างสิ่งที่ทำจริงใน `apps/task-tracker`
3. **ข้อแลกเปลี่ยน / การต่อยอด (1 ประโยค):** บอก Trade-off หรือสิ่งที่จะอัปเกรดเมื่อระบบโตขึ้น

## เครื่องมือและแนวคิดหลัก

ทบทวน 6 เสาหลักที่ผู้สัมภาษณ์สาย Junior/Mid Full-Stack ถามบ่อยที่สุด:
- **Containerization:** Image vs Container, Multi-stage build, Layer caching, Non-root `USER`, `.dockerignore`, Docker Bridge DNS, Named Volumes
- **Networking & Edge:** Reverse Proxy (`nginx.conf`), `X-Forwarded-For` + `trust proxy`, Same-Origin vs CORS, DNS CNAME + TLS
- **Auth & Security:** `HttpOnly` Cookie vs `localStorage`, `SameSite=Lax`, `Domain=.katapat.dev`, การกัน IDOR, Zod fail-fast env, `helmet` + rate limiting
- **Storage & Data:** Presigned PUT/GET URL vs Backend Proxy, Private Bucket + R2 CORS, Prisma `migrate dev` vs `migrate deploy`, Neon Pooled vs Direct URL
- **Caching & Reliability:** Redis Cache-Aside, `SCAN` vs `KEYS`, TTL safety net, Graceful Degradation, `/api/health`
- **CI/CD:** `npm ci` แบบ Deterministic, Typecheck + Vitest + Docker Build Check ใน GitHub Actions, Zero-Downtime Deploy

## ขั้นตอนการลงมือสร้าง

### แผนซ้อมสัมภาษณ์ 3 วันก่อนวันจริง

1. **วันที่ 1 — วาดแผนภาพจากความจำ:** ลองวาดทั้ง Local 6-Container Compose และ Production Cloud (`tasks.katapat.dev` → `api.tasks.katapat.dev` → Neon/Upstash/R2) บนกระดาษเปล่าให้เสร็จใน 3 นาที
2. **วันที่ 2 — ซ้อมเจาะคลังคำถามด้านล่าง:** อ่านคำถามทีละข้อในส่วน `## เจาะลึกคำถามสัมภาษณ์` แล้ว **พูดตอบออกเสียงก่อน** ค่อยคลิกเปิดดูแนวคำตอบ
3. **วันที่ 3 — เตรียมเรื่องเล่า "บั๊กที่แก้ยากที่สุด":** เลือกบั๊กจริง 1–2 เคสที่เจอตอนลงมือทำ (เช่น `403 SignatureDoesNotMatch` ระหว่าง `minio:9000` กับ `localhost:9000`, Nginx ตัด `/api/`, หรือ Cookie ข้ามโดเมน) แล้วเรียบเรียงเป็น 4 ขั้น: *อาการที่เจอ → วิธีไล่หาสาเหตุ (Logs/DevTools/curl) → ต้นตอจริง → วิธีแก้ถาวร*

## จุดตรวจสอบก่อนไปต่อ

ลองอัดเสียงตัวเองอธิบายสถาปัตยกรรม `apps/task-tracker` ตั้งแต่เบราว์เซอร์ถึงฐานข้อมูลภายใน 60 วินาที แล้วเปิดฟังซ้ำ:
- คุณอธิบายเหตุผลของ Presigned URL, `HttpOnly` Cookie บน `.katapat.dev`, Redis Fallback และ Multi-Stage Dockerfile ครบไหม?
- คุณแยกความต่างระหว่าง Local Nginx กับ Production Vercel/Render ได้คล่องโดยไม่ลังเลไหม?

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ตอบแบบกว้าง ๆ ว่า "ใช้ Docker เพราะทำให้เว็บเร็วขึ้น":** Docker ไม่ได้ทำให้ Node.js รันเร็วขึ้นอย่างวิเศษ แต่แก้ปัญหา **Reproducible Packaging, Environment Parity และการแยก Process (Isolation)** — พูดให้แม่นยำตามหลักวิศวกรรมเสมอ!

> [!TIP]
> **ถ้าเจอคำถามขั้นสูงที่ยังไม่เคยทำจริง (เช่น Kubernetes ภายใน):** ตอบอย่างซื่อสัตย์ว่า *"ผมยังไม่เคยดูแล Kubernetes บน Production จริง แต่จากที่ทำ Docker Compose และ Healthcheck ทำให้เข้าใจปัญหาที่ K8s เข้ามาแก้ เช่น Multi-node scheduling, Rolling zero-downtime deploy และ Service discovery"* ความซื่อสัตย์ + Mental Model ที่ถูก ได้คะแนนสูงกว่าการเดาสุ่มเสมอ

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: What is the difference between a Docker Image and a Docker Container? (Docker Image ต่างจาก Container ยังไง)
"**Docker Image** คือแม่พิมพ์แบบ Read-Only ที่สร้างเป็นชั้น ๆ (Layers) จาก `Dockerfile` ส่วน **Container** คือโปรเซสที่กำลังรันจริงโดยสร้างขึ้นมาจาก Image นั้นและมีชั้น Writable บาง ๆ อยู่ด้านบน เพราะ Container เป็นแบบชั่วคราว (Ephemeral) ระบบ `task-tracker` ของเราจึงไม่เก็บข้อมูลถาวรไว้ใน Container แต่แยกไปเก็บใน PostgreSQL, MinIO/R2 และ Named Volumes"

### Q: Why did you need both `S3_ENDPOINT` and `S3_PUBLIC_ENDPOINT` in Docker Compose? (ทำไมใน Docker Compose ต้องมี S3 Endpoint สองตัว)
"ภายใน Docker Bridge Network ตัว Backend คุยกับ MinIO ผ่านชื่อเซอร์วิส `http://minio:9000` แต่ Presigned URL ถูกเรียกโดย **เบราว์เซอร์ของผู้ใช้** ซึ่งไม่รู้จักชื่อ `minio` และเนื่องจาก AWS Signature V4 นำ `Host` header ไปคำนวณลายเซ็นด้วย เราจึงแก้ชื่อโฮสต์ทีหลังไม่ได้ ต้องแยก `s3Signer` Client ที่ใช้ `S3_PUBLIC_ENDPOINT` (`http://localhost:9000` ในเครื่อง และใช้ค่าเดียวกับ `S3_ENDPOINT` เมื่อขึ้น Cloudflare R2)"

### Q: Explain how CORS works and why `CORS_ORIGIN=*` fails with `HttpOnly` cookies. (CORS ทำงานยังไง และทำไมใช้ `*` คู่กับ Cookie ไม่ได้)
"CORS คือนโยบายความปลอดภัยของเบราว์เซอร์ที่คุมว่าเว็บต้นทาง (Origin) ไหนมีสิทธิ์อ่านผลลัพธ์จาก API ข้ามโดเมน เมื่อ `fetch()` ส่ง `credentials: 'include'` เพื่อแนบ `HttpOnly` Cookie มาตรฐาน Fetch จะห้ามไม่ให้ใช้ `Access-Control-Allow-Origin: *` เพื่อกันเว็บอันตรายแอบอ่านข้อมูลผู้ใช้ Backend จึงต้องระบุ Origin ชัดเจน (`https://tasks.katapat.dev`) คู่กับ `Access-Control-Allow-Credentials: true`"

### Q: How do you guarantee the backend stays up if Redis crashes or hits Upstash free-tier limits? (มั่นใจได้ยังไงว่า Backend จะไม่ล่มถ้า Redis ล่ม)
"เรามอง Redis เป็นแค่ตัวช่วยเร่งความเร็วแบบ Optional ในรูปแบบ Cache-Aside โดยตั้ง `ioredis` ให้มี `connectTimeout: 2000` และ `maxRetriesPerRequest: 1` พร้อมครอบ `cacheGet`/`cacheSet`/`invalidate` ด้วย `try/catch` หาก Redis ล่ม `GET /api/tasks` จะสลับไปอ่าน PostgreSQL โดยตรงทันที และ `/api/health` จะรายงาน `200 OK` (`redis: 'degraded'`) โดยไม่ทำให้คอนเทนเนอร์ล่ม"

### Q: What happens step-by-step when you merge a Pull Request into `main`? (ไล่ขั้นตอนทั้งหมดตั้งแต่ Merge PR เข้า `main` จนขึ้น Production)
"เริ่มจาก GitHub Actions รันงานแบบขนานบน Ubuntu: `npm ci`, `prisma generate`, `tsc --noEmit`, Vitest และทดลอง `docker build` ทั้งสอง Dockerfile เมื่อผ่านและ Merge เข้า `main` ตัว Vercel จะ build React/Vite Static ขึ้น Edge ที่ `tasks.katapat.dev` ส่วน Render จะ build Backend Docker Image รัน `prisma migrate deploy` เช็ก `GET /api/health` จนได้ `200 OK` แล้วค่อยสลับทราฟฟิกจริงมาที่ `api.tasks.katapat.dev`"

### Q: Why use Nginx Reverse Proxy locally, and what replaces it in production? (ทำไมในเครื่องใช้ Nginx แต่บน Production ไม่ได้ใช้ไฟล์นั้น)
"ใน Local Docker Compose ตัว Nginx พอร์ต `80` ทำหน้าที่รวม `/` (Frontend) และ `/api/` (Backend) ให้อยู่ Origin เดียว (`http://localhost`), ทำ Gzip, ส่งต่อ `X-Forwarded-For` และซ่อนพอร์ตภายใน ส่วนบน Production (Vercel + Render) ทั้งสองแพลตฟอร์มมี Managed Edge Reverse Proxy และ HTTPS อัตโนมัติอยู่แล้ว เราจึงไม่ใช้ `nginx.conf` เดิม แต่เชื่อม `tasks.katapat.dev` กับ `api.tasks.katapat.dev` ด้วย CORS และ `Domain=.katapat.dev` Same-Site Cookie แทน"
