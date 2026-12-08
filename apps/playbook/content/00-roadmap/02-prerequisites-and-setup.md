---
id: "00-02"
module: "00-roadmap"
moduleTitle: "ภาพรวมและสถาปัตยกรรมระบบ"
order: 2
title: "การเตรียมเครื่องมือ Local และบัญชี Free-Tier Cloud"
subtitle: "ตรวจสอบ Node, Docker, Git และเตรียมบัญชี Cloud ฟรีให้ครบก่อนเริ่มลงมือ"
estimatedMinutes: 20
difficulty: "beginner"
tools: ["Node.js", "Docker Desktop", "Git", "Neon", "Upstash", "Cloudflare R2", "Vercel", "Render"]
checklist:
  - "ตรวจสอบเวอร์ชัน Node.js >= 20, npm >= 10, Git และ Docker Compose v2 ใน Terminal"
  - "ทดสอบรันคอนเทนเนอร์ hello-world เพื่อยืนยันว่า Docker Daemon ทำงานปกติ"
  - "สมัครบัญชี Free-Tier ของ GitHub, Neon, Upstash, Vercel และ Render"
  - "เลือกแนวทาง Object Storage: Cloudflare R2 (ต้องผูกบัตร, 0 Egress) หรือ Supabase Storage S3 (ไม่ต้องผูกบัตร)"
---

## ทำไมเรื่องนี้ถึงสำคัญ

ปัญหา "รันในเครื่องได้ แต่ไปพังบน CI หรือ Render" มักเกิดจากเวอร์ชันเครื่องมือไม่ตรงกัน การเช็กเวอร์ชัน **Node.js LTS** และ **Docker Compose v2** (`docker compose` แบบเว้นวรรค ไม่ใช่ `docker-compose` รุ่นเก่า) ตั้งแต่วันแรกจะช่วยประหยัดเวลาดีบักไปได้หลายชั่วโมง

## เครื่องมือและแนวคิดหลัก

- **Node.js 20+ / 22+ LTS:** รองรับ ES2022, `fetch` ในตัว และตรงกับ base image `node:22-alpine` ที่ใช้ใน Dockerfile
- **Docker Desktop (macOS/Windows) หรือ Docker Engine (Linux):** ใช้รัน Linux Container ในเครื่องและมี `docker compose` v2 มาให้พร้อม
- **Git + SSH Key:** ทำให้ push ได้ทั้งโค้ดปกติและไฟล์ `.github/workflows/ci.yml` โดยไม่ติดปัญหา OAuth `workflow` scope
- **DNS Manager ของโดเมน `katapat.dev`:** ใช้เพิ่ม CNAME ในโมดูล 05 สำหรับ `tasks.katapat.dev` (Vercel) และ `api.tasks.katapat.dev` (Render)

## ขั้นตอนการลงมือสร้าง

### 1. ตรวจสอบเวอร์ชัน CLI ในเครื่อง

```bash
node -v                # ควรได้ v20.x หรือ v22.x+
npm -v                 # ควรได้ 10.x+
git --version          # ควรได้ git version 2.x+
docker --version       # ควรได้ Docker version 24.x+
docker compose version # ควรได้ Docker Compose version v2.x+
```

### 2. ทดสอบว่า Docker Daemon ทำงานปกติ

```bash
docker run --rm hello-world
```

หาก Docker Desktop ยังไม่เปิด ให้เปิดแอป Docker Desktop ก่อนแล้วรอจนสถานะเป็นสีเขียว

### 3. VS Code Extensions ที่แนะนำ

- **Prisma** (`Prisma.prisma`) — ไฮไลต์และจัดฟอร์แมต `schema.prisma`
- **Docker** (`ms-azuretools.vscode-docker`) — ช่วยตรวจ Dockerfile และดูคอนเทนเนอร์
- **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`) — เติมคลาสอัตโนมัติ
- **REST Client** หรือ **Thunder Client** — ยิงทดสอบ API ควบคู่กับ `curl`

### 4. ตารางบัญชี Free-Tier Cloud ที่ต้องใช้

ล็อกอินด้วยบัญชี GitHub ทุกบริการที่รองรับเพื่อให้เชื่อมต่อ Auto-Deploy ได้สะดวก:

| บริการ | โควตา Free Tier | ต้องผูกบัตร? | หน้าที่ |
|---|---|---|---|
| **GitHub** | Public repo ไม่จำกัด, 2,000 CI นาที/เดือน | ไม่ต้อง | เก็บโค้ด + GitHub Actions CI |
| **Neon** | พื้นที่ 0.5 GB, autosuspend compute | ไม่ต้อง | PostgreSQL บนคลาวด์ (`DATABASE_URL` + `DIRECT_URL`) |
| **Upstash** | 10,000 คำสั่ง/วัน, 256 MB | ไม่ต้อง | TLS Redis (`REDIS_URL`) |
| **Cloudflare R2** | พื้นที่ 10 GB, ไม่คิดค่า Egress | **ต้องผูกบัตร** | Object Storage หลัก (S3-compatible) |
| **Supabase Storage** *(สำรอง)* | พื้นที่ 1 GB, รองรับ S3 Protocol | **ไม่ต้อง** | ทางเลือกแทน R2 กรณีไม่อยากผูกบัตร |
| **Render** | 750 ชม./เดือน, RAM 512 MB | ไม่ต้อง | รัน Docker Container ของ Backend |
| **Vercel** | Bandwidth 100 GB/เดือน + Custom Domain | ไม่ต้อง | โฮสต์ React/Vite SPA |

> [!TIP]
> ตอนนี้ยังไม่ต้องสร้าง Database หรือ Bucket บนคลาวด์ก็ได้ครับ โมดูล 01 ถึง 04 จะรันในเครื่อง 100% ก่อนแล้วค่อยขึ้นคลาวด์ในโมดูล 05

## จุดตรวจสอบก่อนไปต่อ

รันคำสั่งตรวจรวมในบรรทัดเดียว:

```bash
node -v && npm -v && docker compose version && ssh -T git@github.com
```

ผลลัพธ์ที่คาดหวัง: แสดงเวอร์ชันครบทุกตัว และ GitHub SSH ตอบกลับว่า `You've successfully authenticated`

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **`Cannot connect to the Docker daemon`** — บน macOS ต้องเปิด Docker Desktop ให้สถานะพร้อมทำงานก่อนเสมอ เช็กได้ด้วย `docker info`

> [!WARNING]
> **ความต่างสถาปัตยกรรม CPU บน Apple Silicon (M1–M4):** เครื่อง Mac จะ build image เป็น `linux/arm64` ขณะที่เซิร์ฟเวอร์ Render รัน `linux/amd64` แต่เพราะ Render ดึง `Dockerfile` จาก GitHub ไป build ใหม่เองบนฝั่ง `amd64` จึงใช้งานได้ปกติ เพียงแค่อย่า hardcode `--platform=linux/arm64` ลงใน Dockerfile

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why does CPU architecture (`arm64` vs `amd64`) matter when building Docker images on Apple Silicon Macs? (ทำไม CPU arm64 กับ amd64 ถึงมีผลกับ Docker Image)
"Docker Container ใช้ Linux Kernel ร่วมกับโฮสต์และรันคำสั่ง CPU ตรง ๆ Image ที่ build บนเครื่อง Mac Apple Silicon (`linux/arm64`) จะรันบนเซิร์ฟเวอร์คลาวด์ `amd64` ไม่ได้และขึ้น `exec format error` เว้นแต่จะ build แบบ multi-arch ด้วย `docker buildx` หรือให้แพลตฟอร์ม CI/CD อย่าง Render build จาก `Dockerfile` บนเครื่อง `amd64` โดยตรง"

### Q: Why pin `node:22-alpine` instead of `node:latest` in Dockerfiles? (ทำไมต้องระบุเวอร์ชัน Node แทน `latest`)
"การปักหมุดเวอร์ชัน LTS เช่น `node:22-alpine` ช่วยให้ build ทำซ้ำได้ผลเดิมเสมอ (reproducible builds) ได้อัปเดตแพตช์ความปลอดภัยต่อเนื่อง และไม่เสี่ยงเจอ breaking change แบบไม่ทันตั้งตัวเมื่อ Node ออกเวอร์ชันหลักใหม่"
