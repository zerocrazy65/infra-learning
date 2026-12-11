---
id: "04-03"
module: "04-containers-and-nginx"
moduleTitle: "Docker Containers และ Nginx"
order: 14
title: "รันครบ 6 คอนเทนเนอร์ด้วย Docker Compose (Local Parity)"
subtitle: "ผสาน nginx, frontend, backend, postgres, redis และ minio พร้อม Healthcheck และ Volumes"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["Docker Compose", "Docker Networking", "Named Volumes", "MinIO", "Healthcheck"]
diagram: "compose-network"
checklist:
  - "เขียน apps/task-tracker/docker-compose.yml ครบ 6 เซอร์วิส + minio-init สร้าง bucket อัตโนมัติ"
  - "ใช้ depends_on คู่กับ condition: service_healthy ให้ backend รอ postgres และ redis พร้อมจริงก่อน"
  - "สตาร์ตทั้งระบบด้วย docker compose up --build และทดสอบใช้งานครบวงจรที่ http://localhost"
  - "ฝึกใช้คำสั่งดีบัก docker compose ps, logs, exec และเข้าใจความต่างระหว่าง down กับ down -v"
---

## ทำไมเรื่องนี้ถึงสำคัญ

การมานั่งเปิด Postgres, Redis, MinIO, Express, Vite และ Nginx แยกทีละ 6 Terminal ทั้งช้าและส่งต่อให้ทีมรันไม่ได้ แต่ด้วยคำสั่งเดียว `docker compose up --build` ตัว Docker จะสร้าง Bridge Network ส่วนตัวที่ทุกคอนเทนเนอร์เรียกหากันผ่าน **ชื่อเซอร์วิส (Internal DNS)**, เก็บข้อมูลถาวรไว้ใน **Named Volumes** และรอเปิดตามลำดับอย่างถูกต้องด้วย **`HEALTHCHECK`**

## เครื่องมือและแนวคิดหลัก

- **Container DNS (Bridge Network):** ภายในคอนเทนเนอร์ `backend` คำว่า `localhost` หมายถึง *ตัวคอนเทนเนอร์ backend เอง* ไม่ใช่เครื่อง Mac และไม่ใช่ Postgres! ต้องเรียกหากันด้วยชื่อเซอร์วิส: `postgres:5432`, `redis:6379`, `minio:9000`
- **Named Volumes (`pg_data`, `minio_data`):** เก็บข้อมูลฐานข้อมูลและไฟล์แนบให้รอดแม้สั่ง `docker compose down` หรือ rebuild คอนเทนเนอร์ จะถูกล้างเฉพาะเมื่อสั่ง `docker compose down -v`
- **`depends_on` + `condition: service_healthy`:** ถ้าใช้ `depends_on` เฉย ๆ Docker จะรอแค่โปรเซสสตาร์ต ทำให้ Backend ล่มระหว่างที่ Postgres ยังเตรียมตารางไม่เสร็จ การผูก `service_healthy` ทำให้ Backend รอจน `pg_isready` ผ่านจริงก่อน
- **Init Container (`minio-init`):** ใช้ `minio/mc` สร้าง bucket `task-attachments` ให้อัตโนมัติตอนบูตครั้งแรก ไม่ต้องมานั่งคลิกสร้างเอง

## ขั้นตอนการลงมือสร้าง

### 1. ลบคอนเทนเนอร์เดี่ยวที่รันไว้จากโมดูลก่อนหน้า

```bash
docker rm -f task-tracker-pg task-tracker-redis task-tracker-minio 2>/dev/null || true
```

### 2. เขียน `apps/task-tracker/docker-compose.yml`

`docker-compose.yml` คือ **ไฟล์แผนผังสั่งเปิดระบบทั้งหมดด้วยคำสั่งเดียว** โดยระบุครบทั้ง 6 เซอร์วิสหลัก + 1 ตัวช่วย (`postgres` ฐานข้อมูล, `redis` แคช, `minio` จำลอง S3, `minio-init` สร้าง bucket อัตโนมัติ, `backend` API, `frontend` เว็บ และ `nginx` ประตูพอร์ต 80) รวมถึงผูก `volumes` เก็บข้อมูลถาวรไว้ท้ายไฟล์

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-postgres}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-postgres}
      POSTGRES_DB: ${POSTGRES_DB:-task_tracker}
    volumes:
      - pg_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-postgres} -d ${POSTGRES_DB:-task_tracker}"]
      interval: 5s
      timeout: 5s
      retries: 10

  redis:
    image: redis:7-alpine
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

  minio:
    # ใช้ pgsty/minio แทน minio/minio ที่ถูกถอดออกจาก Docker Hub (มี mc ในตัวสำหรับ healthcheck)
    image: pgsty/minio:latest
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${S3_ACCESS_KEY_ID:-minioadmin}
      MINIO_ROOT_PASSWORD: ${S3_SECRET_ACCESS_KEY:-minioadmin123}
    ports:
      - "9000:9000"   # จำเป็นเพื่อให้เบราว์เซอร์อัปโหลดตรงผ่าน Presigned URL ได้
      - "9001:9001"   # หน้าเว็บ MinIO Console
    volumes:
      - minio_data:/data
    healthcheck:
      test: ["CMD", "mc", "ready", "local"]
      interval: 5s
      timeout: 5s
      retries: 10

  minio-init:
    image: pgsty/mc:latest
    depends_on:
      minio:
        condition: service_healthy
    entrypoint: >
      /bin/sh -c "
      mc alias set local http://minio:9000 ${S3_ACCESS_KEY_ID:-minioadmin} ${S3_SECRET_ACCESS_KEY:-minioadmin123};
      mc mb --ignore-existing local/${S3_BUCKET:-task-attachments};
      exit 0;
      "

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      NODE_ENV: development
      PORT: 4000
      DATABASE_URL: postgresql://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD:-postgres}@postgres:5432/${POSTGRES_DB:-task_tracker}?schema=public
      DIRECT_URL: postgresql://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD:-postgres}@postgres:5432/${POSTGRES_DB:-task_tracker}?schema=public
      JWT_SECRET: ${JWT_SECRET:-dev-super-secret-jwt-key-at-least-32-chars}
      JWT_EXPIRES_IN: 7d
      COOKIE_NAME: task_tracker_token
      COOKIE_DOMAIN: ""
      CORS_ORIGIN: http://localhost
      REDIS_URL: redis://redis:6379
      S3_REGION: us-east-1
      S3_ENDPOINT: http://minio:9000
      S3_PUBLIC_ENDPOINT: http://localhost:9000
      S3_BUCKET: ${S3_BUCKET:-task-attachments}
      S3_ACCESS_KEY_ID: ${S3_ACCESS_KEY_ID:-minioadmin}
      S3_SECRET_ACCESS_KEY: ${S3_SECRET_ACCESS_KEY:-minioadmin123}
      S3_FORCE_PATH_STYLE: "true"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      minio:
        condition: service_healthy

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        VITE_API_URL: ""
    depends_on:
      - backend

  nginx:
    image: nginx:1.27-alpine
    ports:
      - "80:80"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    depends_on:
      - frontend
      - backend

volumes:
  pg_data:
  minio_data:
```

### 3. สตาร์ตและฝึกคำสั่งดีบัก

```bash
cd apps/task-tracker
docker compose up --build -d
docker compose ps
docker compose logs -f backend
```

ชุดคำสั่งดีบักคอนเทนเนอร์ที่ควรใช้ให้คล่อง:
- `docker compose ps` — ดูสถานะและป้าย `(healthy)` ของทุกคอนเทนเนอร์
- `docker compose logs --tail=100 -f backend` — ดู Pino JSON log แบบเรียลไทม์
- `docker compose exec backend sh` — เข้าไปเช็กไฟล์/env ในคอนเทนเนอร์ที่กำลังรัน
- `docker compose exec postgres psql -U postgres -d task_tracker` — query ดูตารางใน DB ตรง ๆ
- `docker compose down` — ปิดคอนเทนเนอร์โดย **ยังเก็บ** ข้อมูลใน Volume ไว้ (`down -v` คือล้างข้อมูลทิ้งหมด!)

## จุดตรวจสอบก่อนไปต่อ

1. เปิด `http://localhost` (ไม่ต้องใส่เลขพอร์ต เพราะวิ่งผ่าน Nginx พอร์ต 80)
2. สมัครสมาชิก, สร้าง Task, แนบไฟล์รูป/PDF (อัปโหลดตรงไป `http://localhost:9000`), กด Refresh ยืนยัน SPA + `HttpOnly` Cookie และเช็ก `curl http://localhost/api/health` → `{"status":"ok","db":"ok","redis":"ok"}`
3. รัน `docker compose restart backend` แล้วยืนยันว่า Task และไฟล์แนบยังอยู่ครบไม่หาย

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ใส่ `localhost` ใน `DATABASE_URL` หรือ `REDIS_URL` ใน `docker-compose.yml`:** ในคอนเทนเนอร์ `backend` คำว่า `localhost:5432` จะชี้เข้าตัวเองแล้วขึ้น `ECONNREFUSED` ต้องใช้ชื่อเซอร์วิส (`postgres:5432`, `redis:6379`, `minio:9000`) เสมอ

> [!WARNING]
> **พอร์ต 80 ในเครื่องถูกโปรแกรมอื่นใช้งานอยู่:** แค่แก้พอร์ตของ `nginx` เป็น `"8080:80"` และปรับ `CORS_ORIGIN: http://localhost:8080` ส่วนอื่นทั้งหมดภายใน Docker network ไม่ต้องแก้เลย

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why isn't plain `depends_on` enough to stop a backend from crashing on PostgreSQL startup? (ทำไม `depends_on` เฉย ๆ ไม่พอที่จะกัน Backend ล่มตอน DB กำลังบูต)
"`depends_on` เปล่า ๆ รอแค่ให้คอนเทนเนอร์ Postgres สตาร์ตโปรเซสขึ้นเท่านั้น ไม่ได้รอจน PostgreSQL พร้อมรับการเชื่อมต่อ TCP การใช้ `condition: service_healthy` คู่กับ `pg_isready` healthcheck ทำให้ Backend รอจน DB พร้อมรับ migration และ query จริง ๆ ก่อนค่อยเริ่มทำงาน"

### Q: What is the difference between `docker compose down` and `docker compose down -v`? (`down` ต่างจาก `down -v` ยังไง)
"`docker compose down` หยุดและลบคอนเทนเนอร์กับเครือข่ายชั่วคราว แต่ **ยังเก็บ Named Volumes (`pg_data`, `minio_data`) ไว้** ข้อมูลจึงไม่หาย ส่วนการเติม `-v` จะลบ Volume ทิ้งทั้งหมดด้วย ใช้เฉพาะตอนอยากล้างฐานข้อมูลทดสอบใหม่ตั้งแต่ศูนย์"
