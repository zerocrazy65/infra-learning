---
id: "04-02"
module: "04-containers-and-nginx"
moduleTitle: "Docker Containers และ Nginx"
order: 13
title: "Nginx Reverse Proxy และความต่างกับ Cloud Edge"
subtitle: "กระจายเส้นทาง / และ /api บนพอร์ต 80, ส่งต่อ Proxy Headers และเทียบกับ Vercel + Render"
estimatedMinutes: 30
difficulty: "intermediate"
tools: ["Nginx", "Reverse Proxy", "HTTP Headers", "CORS"]
diagram: "nginx-proxy"
checklist:
  - "เขียน apps/task-tracker/nginx/nginx.conf แยก / ไป frontend:8080 และ /api/ ไป backend:4000"
  - "ส่งต่อ Header สำคัญครบถ้วน (Host, X-Real-IP, X-Forwarded-For, X-Forwarded-Proto)"
  - "ตรวจความถูกต้องของไฟล์ config ด้วย nginx -t"
  - "อธิบายความแตกต่างระหว่าง Nginx Reverse Proxy ในเครื่อง กับ Vercel + Render บน Cloud ได้ชัดเจน"
---

## ทำไมเรื่องนี้ถึงสำคัญ

**Reverse Proxy** ทำหน้าที่เป็นประตูหน้าเพียงบานเดียวของระบบหลังบ้านทั้งหมด ใน Local Docker Compose ตัว Nginx จะเปิดแค่พอร์ต `80` (`http://localhost`) แล้วกระจายทราฟฟิกภายใน:
- `GET /...` → ส่งต่อให้ `frontend:8080`
- `/api/...` → ส่งต่อให้ `backend:4000`

เมื่อเบราว์เซอร์คุยผ่าน **Origin เดียว** (`http://localhost`) จะไม่ติด CORS preflight ในเครื่องเลย คุกกี้ `HttpOnly` ทำงานเป็น Same-Origin 100% และไม่ต้องเปิดพอร์ต Postgres/Redis/Express ออกสู่ภายนอกด้วย

## เครื่องมือและแนวคิดหลัก

- **Forward Proxy vs Reverse Proxy:** Forward Proxy ซ่อน *ฝั่ง Client* จากอินเทอร์เน็ต (เช่น VPN) ส่วน Reverse Proxy ซ่อน *ฝั่ง Server* จาก Client (ทำ Routing, TLS termination, Gzip, Rate limiting, Load balancing)
- **Proxy Headers ที่ห้ามลืม:**
  - `Host $host`: ส่งชื่อโดเมนเดิมที่ผู้ใช้เรียกมา
  - `X-Real-IP $remote_addr` และ `X-Forwarded-For $proxy_add_x_forwarded_for`: ส่ง IP จริงของผู้ใช้ให้ Express (`trust proxy`) และ `express-rate-limit`
  - `X-Forwarded-Proto $scheme`: บอก Express ว่าต้นทางเข้ามาเป็น `http` หรือ `https`
- **Local Nginx vs Production Cloud Edge:**
  - **Local:** เราเขียน `nginx.conf` เองเพื่อคุมประตู `http://localhost`
  - **Production:** Vercel Edge เสิร์ฟ `tasks.katapat.dev` และ Render Managed Ingress จัดการ HTTPS ส่งเข้า Express ที่ `api.tasks.katapat.dev` เรา **ไม่ได้** เอา `nginx/nginx.conf` ขึ้น Cloud แต่เปลี่ยนมาตั้งค่า CORS (`credentials: true`) และ `Domain=.katapat.dev` แทน

## ขั้นตอนการลงมือสร้าง

### 1. เขียน `apps/task-tracker/nginx/nginx.conf`

`nginx.conf` คือไฟล์ตั้งค่า "ประตูหน้า" (Reverse Proxy) ของระบบใน Docker Compose แบ่งเป็น 3 ส่วนสำคัญที่ควรดูให้เข้าใจ:
- **`upstream`** — ตั้งชื่อเล่นให้ปลายทางภายใน Docker Network (`frontend:8080` และ `backend:4000`)
- **`location /api/`** — ดักคำขอที่ขึ้นต้นด้วย `/api/` ส่งต่อให้ Express Backend พร้อมแนบ Header IP จริง
- **`location /`** — คำขอที่เหลือทั้งหมด (หน้าเว็บ, JS, CSS) ส่งไปให้ React SPA Container

```nginx
worker_processes auto;

events {
  worker_connections 1024;
}

http {
  include       /etc/nginx/mime.types;
  default_type  application/octet-stream;

  sendfile on;
  keepalive_timeout 65;

  # บีบอัด JSON และ JS ช่วยลดขนาดการส่งข้อมูล
  gzip on;
  gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;

  upstream frontend_upstream {
    server frontend:8080;
  }

  upstream backend_upstream {
    server backend:4000;
  }

  server {
    listen 80;
    server_name localhost;

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    # ส่ง /api/* ไป Express (ไม่ใส่ / ท้าย proxy_pass เพื่อคง prefix /api ไว้!)
    location /api/ {
      proxy_pass http://backend_upstream;
      proxy_http_version 1.1;

      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
      proxy_set_header X-Forwarded-Proto $scheme;

      proxy_read_timeout 60s;
    }

    # เส้นทางที่เหลือทั้งหมดส่งไป React SPA container
    location / {
      proxy_pass http://frontend_upstream;
      proxy_http_version 1.1;

      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
      proxy_set_header X-Forwarded-Proto $scheme;
    }
  }
}
```

### 2. ระวังกับดัก Trailing Slash (`/`) ใน `proxy_pass`

สังเกตความต่าง 2 บรรทัดนี้ให้แม่น:
- `location /api/ { proxy_pass http://backend_upstream; }` (ไม่มี `/` ต่อท้าย) → ส่ง `/api/tasks` เป็น **`/api/tasks`** (ตรงกับที่ Express เราตั้งไว้)
- `location /api/ { proxy_pass http://backend_upstream/; }` (มี `/` ต่อท้าย) → **ตัด `/api/` ทิ้ง** เหลือ `/tasks` (จะเจอ 404 ทันที!)

## จุดตรวจสอบก่อนไปต่อ

หลังรัน Docker Compose ในบท `04-03` ให้ตรวจ syntax ของ Nginx:

```bash
docker compose -f apps/task-tracker/docker-compose.yml exec nginx nginx -t
```

ผลลัพธ์ที่คาดหวัง: `syntax is ok` และ `test is successful`

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **เจอ `502 Bad Gateway` จาก Nginx:** แปลว่า Nginx ทำงานปกติ แต่คอนเทนเนอร์ปลายทาง (`backend:4000`) ยังบูตไม่เสร็จ, crash ไปแล้ว หรือฟังอยู่แค่ `127.0.0.1` ให้ไล่ดูด้วย `docker compose logs backend`

> [!WARNING]
> **อย่าสับสนระหว่าง Nginx ใน `frontend/Dockerfile` กับ `nginx/nginx.conf`:** Nginx ตัวเล็กใน `frontend` มีหน้าที่แค่เสิร์ฟไฟล์ Static + SPA fallback (`try_files`) ส่วนคอนเทนเนอร์ `nginx` ด้านนอกคือ **Reverse Proxy Gateway** ที่รวม `/` กับ `/api/` เข้าด้วยกันบนพอร์ต 80

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: What is a Reverse Proxy and why put Nginx in front of Frontend and Backend in Docker Compose? (Reverse Proxy คืออะไร และทำไมวาง Nginx ไว้หน้าสุดใน Compose)
"Reverse Proxy คือตัวกลางฝั่งเซิร์ฟเวอร์ที่รับคำขอทั้งหมดแทนบริการหลังบ้าน ใน Docker Compose ตัว Nginx ฟังพอร์ต `80` แล้วแยก `/` ไป Frontend และ `/api/` ไป Express พร้อมทำ gzip และส่งต่อ Header IP จริง (`X-Forwarded-For`) ทำให้แอปทำงานภายใต้ Origin เดียว (`http://localhost`) ไม่ติด CORS และซ่อนพอร์ตภายในทั้งหมด"

### Q: Why isn't `nginx/nginx.conf` deployed to Vercel or Render in production? (ทำไมตอนขึ้น Production ไม่ได้เอา `nginx.conf` ไปใช้)
"บนสถาปัตยกรรม Free-Tier Cloud ตัว Vercel Global CDN และ Render Managed Ingress ทำหน้าที่เป็น Managed Reverse Proxy (จัดการ HTTPS, HTTP/2, Edge Routing) ให้อยู่แล้ว Local Compose จึงใช้ Nginx เพื่อจำลองระบบ Self-Hosted ส่วน Production ใช้ Managed Cloud Edge คู่กับ CORS และ `Domain=.katapat.dev` Same-Site Cookie"
