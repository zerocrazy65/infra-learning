---
id: "04-01"
module: "04-containers-and-nginx"
moduleTitle: "Docker Containers และ Nginx"
order: 12
title: "พื้นฐาน Docker และ Multi-Stage Non-Root Builds"
subtitle: "ลดขนาด Image, ใช้ Layer Caching ให้คุ้ม และรันคอนเทนเนอร์อย่างปลอดภัยด้วย Non-Root User"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["Docker", "Multi-stage Build", "Alpine Linux", "Nginx"]
diagram: "multi-stage-docker"
checklist:
  - "สร้าง .dockerignore ทั้งฝั่ง backend และ frontend"
  - "เขียน Multi-Stage Non-Root backend/Dockerfile พร้อม prisma generate และ HEALTHCHECK"
  - "เขียน Multi-Stage frontend/Dockerfile ที่คอมไพล์ Vite ไปวางใน nginx:alpine"
  - "Build ทั้งสอง Image ในเครื่องแล้วตรวจสอบขนาดและยืนยันว่าเป็น Non-Root UID"
---

## ทำไมเรื่องนี้ถึงสำคัญ

Dockerfile แบบพื้นฐานที่ copy ทุกอย่างลงใน `node:22` จะได้ Image ใหญ่เกิน **1 GB**, พก TypeScript compiler และ `devDependencies` ขึ้น Production, พัง Layer Cache ทุกครั้งที่แก้โค้ด 1 บรรทัด และรันด้วยสิทธิ์ **`root`** (UID 0) การเขียน **Multi-Stage, Layer-Cached, Non-Root Dockerfile** จึงเป็นทักษะ Docker อันดับหนึ่งที่ถูกถามจริงในห้องสัมภาษณ์

## เครื่องมือและแนวคิดหลัก

- **Layer Caching:** Docker แคชแต่ละบรรทัดจากบนลงล่าง การ `COPY package*.json` แล้วรัน `npm ci` **ก่อน** `COPY src/ ./src/` ทำให้เวลาแก้โค้ด TypeScript ไม่ต้องเสียเวลาโหลด 300 แพ็กเกจใหม่
- **Multi-Stage Build:** Stage 1 (`builder`) ใช้ลง `devDependencies`, รัน `prisma generate` และ `tsc` (หรือ `vite build`) ส่วน Stage 2 (`runner`) เริ่มจาก Base Image เล็ก ๆ แล้วคัดลอกมา **เฉพาะ** `dist/` และ production `node_modules` (หรือไฟล์ Static เข้า `nginx:alpine`)
- **Non-Root User (`USER node` / `USER nginx`):** จำกัดความเสียหายหากเกิดช่องโหว่ Remote Code Execution ในคอนเทนเนอร์
- **`.dockerignore`:** กันไม่ให้ `node_modules` ในเครื่อง, `.env` และ `.git` หลุดเข้าไปใน Docker build context

## ขั้นตอนการลงมือสร้าง

### 1. สร้าง `.dockerignore` ทั้งใน `backend/` และ `frontend/`

`.dockerignore` ทำงานเหมือน `.gitignore` แต่ใช้ตอนรัน `docker build` เพื่อบอก Docker ว่า **ห้ามส่งไฟล์เหล่านี้เข้า Build Context** (เช่น `node_modules` ของเครื่องเราที่อาจคนละ OS กับ Alpine และไฟล์ `.env` ที่เป็นความลับ) ทำให้ build เร็วขึ้นและไม่เสี่ยงความลับรั่ว

```text
# apps/task-tracker/backend/.dockerignore (และ frontend/.dockerignore)
node_modules
dist
.env
.env.*
coverage
*.log
.DS_Store
```

### 2. Backend Multi-Stage Dockerfile (`apps/task-tracker/backend/Dockerfile`)

`Dockerfile` คือสูตรประกอบ Container Image ของ Backend โดยแบ่งเป็น 2 ขั้นชัดเจน: **Stage 1 (`builder`)** ลงเครื่องมือทั้งหมดเพื่อคอมไพล์ TypeScript เป็น `dist/` แล้วทิ้งเครื่องมือเหล่านั้นไป ส่วน **Stage 2 (`runner`)** เก็บเฉพาะ `dist/` + `dependencies` ที่จำเป็น รันด้วยสิทธิ์ `USER node` พร้อม `HEALTHCHECK`

```dockerfile
# Stage 1: Build TypeScript & generate Prisma Client
FROM node:24-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma/
COPY prisma.config.ts ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src/
RUN npx prisma generate && npm run build

# Stage 2: Production runtime (minimal & non-root)
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Prisma engine บน Alpine แนะนำให้มี OpenSSL พร้อมใช้งาน
RUN apk add --no-cache openssl

COPY package.json package-lock.json ./
COPY prisma ./prisma/
COPY prisma.config.ts ./
RUN npm ci --omit=dev && npx prisma generate

COPY --from=builder /app/dist ./dist
RUN chown -R node:node /app

USER node
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/health || exit 1

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
```

> [!TIP]
> การสั่ง `npx prisma migrate deploy && node dist/server.js` ใน `CMD` ทำให้ทุกครั้งที่ Docker Compose หรือ Render สตาร์ตคอนเทนเนอร์ใหม่ ระบบจะรัน SQL migration ที่ค้างอยู่ให้เรียบร้อยก่อนเปิดรับทราฟฟิก

### 3. Frontend Multi-Stage Dockerfile (`apps/task-tracker/frontend/Dockerfile`)

ฝั่ง Frontend ไม่ต้องใช้ Node.js ตอนรันจริงเลย — **Stage 1 (`builder`)** ใช้ Node รัน `vite build` ออกมาเป็นไฟล์ Static HTML/CSS/JS ใน `dist/` ส่วน **Stage 2 (`runner`)** นำไฟล์เหล่านั้นไปวางใน `nginx:alpine` ขนาดเล็ก พร้อมตั้งค่า `try_files` ให้กด Refresh หน้า SPA ได้ไม่ติด 404

```dockerfile
# Stage 1: Compile React + Vite static bundle
FROM node:24-alpine AS builder
WORKDIR /app

ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve static SPA files with Nginx
FROM nginx:1.27-alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html

# SPA fallback เพื่อให้การกด Refresh บน /login หรือ /tasks คืน index.html
RUN printf 'server {\n\
  listen 8080;\n\
  root /usr/share/nginx/html;\n\
  index index.html;\n\
  location / {\n\
    try_files $uri $uri/ /index.html;\n\
  }\n\
}\n' > /etc/nginx/conf.d/default.conf

RUN chown -R nginx:nginx /var/cache/nginx /var/log/nginx /etc/nginx/conf.d && \
    touch /var/run/nginx.pid && chown nginx:nginx /var/run/nginx.pid

USER nginx
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
```

สังเกตว่าเราให้ Nginx ฟังบนพอร์ต `8080` (non-privileged port > 1024) เพื่อให้รันด้วย `USER nginx` แบบ non-root ได้อย่างสมบูรณ์!

## จุดตรวจสอบก่อนไปต่อ

Build ทั้งสอง Image แล้วเช็กขนาดและสิทธิ์ User:

```bash
docker build -t task-tracker-backend ./apps/task-tracker/backend
docker build -t task-tracker-frontend --build-arg VITE_API_URL="" ./apps/task-tracker/frontend
docker images | grep task-tracker
docker run --rm --entrypoint id task-tracker-backend
```

ผลลัพธ์ที่คาดหวัง:
- Frontend Image ขนาดเพียง ~45–55 MB (มีแค่ Alpine + Nginx + ไฟล์ Static ไม่มี Node.js เลย!)
- Backend `id` แสดง `uid=1000(node) gid=1000(node)` (ยืนยัน Non-Root)

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **Prisma พังบน Alpine ด้วย error หา `libssl.so` ไม่เจอ:** `node:24-alpine` ไม่มี OpenSSL ติดมาให้ ต้องใส่ `RUN apk add --no-cache openssl` ใน runner stage เสมอ

> [!WARNING]
> **ไม่พบ `prisma` CLI ตอนรัน `prisma migrate deploy` ใน Production:** ตรวจให้แน่ใจว่าใส่ `"prisma"` ไว้ใน `"dependencies"` ของ `backend/package.json` แล้ว (ไม่ใช่แค่ `devDependencies`) เพื่อให้ `npm ci --omit=dev` ยังเก็บ CLI ไว้ใช้งานได้

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why use a multi-stage Dockerfile instead of a single-stage Dockerfile? (ทำไมต้องใช้ Multi-Stage Dockerfile)
"Multi-stage build แยกเครื่องมือตอน build (TypeScript compiler, Vite, devDependencies) ออกจาก runtime image อย่างเด็ดขาด สำหรับ Frontend เราใช้ Node 22 build ใน Stage 1 แล้วโยนเฉพาะไฟล์ Static ลง `nginx:alpine` ใน Stage 2 ลดขนาดจาก ~900 MB เหลือ ~50 MB ดีพลอยไวขึ้นและลดพื้นผิวการโจมตี (attack surface) ลงมหาศาล"

### Q: Why does the order `COPY package.json` → `RUN npm ci` → `COPY src/` matter? (ทำไมลำดับ COPY package.json ก่อน COPY src/ ถึงสำคัญ)
"Docker สร้าง Image เป็น Layer แบบแคชจากบนลงล่าง ถ้าสั่ง `COPY . .` ก่อน `npm ci` แค่แก้โค้ด 1 ตัวอักษรก็จะทำลายแคชของ `npm ci` จนต้องโหลดแพ็กเกจใหม่ทุกรอบ การแยก lockfile ออกมาก่อนช่วยให้ Docker ใช้ Layer แคชเดิมได้ทันทีตราบใดที่ dependency ไม่เปลี่ยน"
