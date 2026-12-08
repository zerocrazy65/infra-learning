---
id: "05-03"
module: "05-cloud-and-deployment"
moduleTitle: "เชื่อมต่อ Cloud และ Deploy Production"
order: 17
title: "ดีพลอย Frontend SPA ขึ้น Vercel และผูกโดเมน tasks.katapat.dev"
subtitle: "ตั้งค่า Monorepo Root Directory, SPA Rewrite, tasks.katapat.dev และ Same-Site Cookie"
estimatedMinutes: 25
difficulty: "beginner"
tools: ["Vercel", "SPA Routing", "DNS CNAME", "CORS", "HttpOnly Cookie"]
checklist:
  - "เขียน apps/task-tracker/frontend/vercel.json สำหรับ SPA fallback rewrite ไป /index.html"
  - "นำเข้า Repo บน Vercel ด้วย Root Directory apps/task-tracker/frontend และ VITE_API_URL=https://api.tasks.katapat.dev"
  - "ผูก Custom Domain tasks.katapat.dev ผ่าน DNS CNAME และยืนยัน HTTPS"
  - "ทดสอบ Login, Refresh ยืนยัน Cookie, Task CRUD และอัปโหลดเข้า R2 บน https://tasks.katapat.dev"
---

## ทำไมเรื่องนี้ถึงสำคัญ

การดีพลอย Single-Page Application (React Router) ขึ้น Static CDN อย่าง Vercel มีกับดักคลาสสิก 2 อย่าง:
1. **กด Refresh แล้วเจอ 404:** การกดรีเฟรชที่ `https://tasks.katapat.dev/login` จะขอไฟล์ `/login` จาก CDN ตรง ๆ ซึ่งไม่มีอยู่จริง ต้องมี `vercel.json` ทำ Rewrite ส่งกลับไปที่ `/index.html`
2. **ความสอดคล้องของ Origin ข้ามบริการ:** ทั้ง `VITE_API_URL` (Vercel), `CORS_ORIGIN` + `COOKIE_DOMAIN` (Render) และ `AllowedOrigins` (R2 Bucket CORS) ต้องสะกดตรงกับ `https://tasks.katapat.dev` ทุกตัวอักษรและไม่มี `/` ปิดท้าย

## เครื่องมือและแนวคิดหลัก

- **Vercel Edge CDN:** สั่ง `npm run build` แล้วกระจายไฟล์ Static JS/CSS ที่มีแฮชไปยัง Edge ทั่วโลกพร้อม HTTPS อัตโนมัติ
- **`vercel.json` SPA Rewrite:** พาทุกเส้นทาง Client-side (`/login`, `/register`) กลับไปให้ `index.html` และ React Router จัดการ
- **Same-Site Subdomain Cookie:**
  - Frontend: `https://tasks.katapat.dev`
  - Backend: `https://api.tasks.katapat.dev`
  - Cookie: `Domain=.katapat.dev; Path=/; HttpOnly; Secure; SameSite=Lax`
  - เบราว์เซอร์จัดเป็น **Same-Site** จึงส่ง `HttpOnly` Cookie ผ่านได้ทุกเบราว์เซอร์ (รวม Safari/iOS)!
- **ทางเลือกสำรอง (ก่อนผูกโดเมนจริง):** หากต้องการทดสอบบนโดเมน `*.vercel.app` ก่อนตั้ง DNS สามารถเพิ่มกฎ Proxy ใน `vercel.json` (`{ "source": "/api/(.*)", "destination": "https://<your-render>.onrender.com/api/$1" }`) คู่กับ `VITE_API_URL=""` และเว้น `COOKIE_DOMAIN` ว่างไว้เพื่อให้คุกกี้เป็น Same-Origin 100%

## ขั้นตอนการลงมือสร้าง

### 1. สร้าง `apps/task-tracker/frontend/vercel.json`

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

*(หมายเหตุ: หากใช้ทางเลือกสำรอง Vercel `/api/*` proxy ให้วางกฎ `/api/(.*)` ไว้ **ด้านบน** `/(.*)` เสมอ!)*

### 2. Import โปรเจกต์บน Vercel

1. เข้า [Vercel Dashboard](https://vercel.com/new) → **Import Git Repository** → เลือก `infra-learning`
2. ตั้งค่า Build Settings:
   - **Project Name:** `task-tracker`
   - **Framework Preset:** `Vite`
   - **Root Directory:** `apps/task-tracker/frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. เพิ่ม Environment Variable (Production):
   - `VITE_API_URL` = `https://api.tasks.katapat.dev`
4. กด **Deploy**

### 3. ผูก Custom Domain (`tasks.katapat.dev`)

1. ในโปรเจกต์ Vercel → **Settings → Domains** → เพิ่ม `tasks.katapat.dev`
2. เพิ่มเรคอร์ด **CNAME** ใน DNS ของ `katapat.dev`:
   - **Type:** `CNAME`
   - **Name:** `tasks`
   - **Target:** `cname.vercel-dns.com`
3. รอประมาณ 1 นาทีจนสถานะ DNS และ HTTPS ขึ้น Valid

### 4. โบนัส: ดีพลอยเว็บคู่มือนี้ขึ้น `infra-learning.katapat.dev` ได้ด้วย!

เพราะเราเตรียม `apps/playbook/vercel.json` ไว้เรียบร้อยแล้ว คุณสามารถ Import Repo เดิมอีกครั้งบน Vercel โดยชี้ Root Directory ไปที่ `apps/playbook` แล้วผูก `infra-learning.katapat.dev` เพื่อเปิดอ่านคู่มือนี้บนมือถือได้ทุกที่!

## จุดตรวจสอบก่อนไปต่อ

เปิด `https://tasks.katapat.dev` ในหน้าต่าง Incognito/Private (ทดสอบทั้ง Chrome และ Safari/มือถือ):
1. สมัครสมาชิกแล้วลองกด Refresh ที่ `/` และ `/login` → ไม่มี 404 และ Session ยังคงอยู่ผ่าน `HttpOnly` Cookie
2. สร้าง Task แล้วแนบรูปและ PDF → เปิด DevTools Network tab ยืนยันว่ายิง `PUT` ตรงเข้า Cloudflare R2 ได้ `200 OK`
3. โหลดหน้าใหม่แล้วกดดูไฟล์แนบ → ยืนยันว่า Presigned `GET` เปิดไฟล์ส่วนตัวได้สำเร็จ

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ใส่ `/` ปิดท้ายใน `CORS_ORIGIN`:** ค่า `https://tasks.katapat.dev/` (มี slash ท้าย) จะไม่ตรงกับ Header `Origin: https://tasks.katapat.dev` ของเบราว์เซอร์ ทำให้ติด CORS ทันที ห้ามใส่ `/` ปิดท้ายใน `CORS_ORIGIN`

> [!WARNING]
> **ลิงก์ Preview (`*.vercel.app`) จะไม่แชร์คุกกี้ `.katapat.dev`:** นี่คือพฤติกรรมความปลอดภัยที่ถูกต้อง ให้ทดสอบ Auth เต็มระบบบน `https://tasks.katapat.dev` (หรือเปิดใช้กฎ `/api/*` rewrite สำหรับ Preview branch)

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why does refreshing `/login` on a React SPA return 404 on static hosting without a rewrite rule? (ทำไมกด Refresh บน `/login` ของ React SPA แล้วขึ้น 404 ถ้าไม่ตั้ง Rewrite)
"React Router จัดการเส้นทางฝั่ง Client ผ่าน Browser History API ตอนคลิกภายในเว็บ React เป็นคนสลับหน้าเอง แต่เมื่อกด Refresh บน `/login` เบราว์เซอร์จะยิง `GET /login` ไปขอไฟล์จริงจาก CDN เมื่อไม่มีไฟล์นั้นอยู่จึงตอบ 404 เราจึงต้องตั้ง fallback rewrite (`/(.*) -> /index.html`) ให้ส่งหน้าหลักกลับไปเพื่อให้ React Router ทำงานต่อ"

### Q: How did you avoid third-party cookie blocking between Vercel and Render? (แก้ปัญหาเบราว์เซอร์บล็อก Third-party Cookie ระหว่าง Vercel กับ Render ยังไง)
"เบราว์เซอร์มอง `*.vercel.app` กับ `*.onrender.com` เป็นคนละ Site และบล็อก Cross-site Cookie (เช่น Safari ITP) เราแก้ด้วยการผูกซับโดเมนใต้โดเมนหลักเดียวกันคือ `tasks.katapat.dev` (Vercel) และ `api.tasks.katapat.dev` (Render) ทำให้เบราว์เซอร์จัดเป็น **Same-Site** และยอมส่ง `HttpOnly; Secure; SameSite=Lax; Domain=.katapat.dev` Cookie ได้อย่างเสถียรทุกเบราว์เซอร์"
