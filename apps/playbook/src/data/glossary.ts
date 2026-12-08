import type { GlossaryEntry } from '../types/playbook';

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  // Tools
  {
    term: 'Docker & Multi-Stage Builds',
    category: 'tool',
    summary:
      'แพ็กแอปและ runtime ให้อยู่ใน container image เดียวที่รันเหมือนกันทุกเครื่อง โดย Multi-stage build จะคอมไพล์ TypeScript/Vite ใน stage แรก แล้วคัดลอกเฉพาะไฟล์ production ลง runtime image ขนาดเล็กที่รันด้วย non-root user',
    example: 'docker build -t task-tracker-backend ./backend',
    chapterPath: '/chapter/04-containers-and-nginx/01-docker-fundamentals-and-multistage',
  },
  {
    term: 'Nginx Reverse Proxy',
    category: 'tool',
    summary:
      'ประตูทางเข้า HTTP เดียวใน Local Docker Compose ที่กระจายเส้นทาง "/" ไปยัง frontend และ "/api" ไปยัง Express backend บน origin เดียวกัน ทำให้ไม่ต้องติดปัญหา CORS ตอนรันในเครื่อง',
    example: 'location /api/ { proxy_pass http://backend_upstream; }',
    chapterPath: '/chapter/04-containers-and-nginx/02-nginx-reverse-proxy',
  },
  {
    term: 'Prisma ORM',
    category: 'tool',
    summary:
      'เครื่องมือจัดการ Schema, Migration และ Query สำหรับ PostgreSQL แบบ type-safe ใช้ "prisma migrate dev" ในเครื่อง และใช้ "prisma migrate deploy" บน Production เท่านั้น',
    example: 'npx prisma migrate deploy',
    chapterPath: '/chapter/01-local-backend/02-prisma-and-postgresql',
  },
  {
    term: 'Cloudflare R2 & MinIO',
    category: 'tool',
    summary:
      'Object Storage มาตรฐาน S3 สำหรับเก็บรูปและ PDF โดย MinIO ใช้จำลองใน Local Docker Compose ส่วน Cloudflare R2 (ไม่คิดค่า Egress) หรือ Supabase Storage S3 ใช้บน Production ผ่าน AWS SDK v3 ชุดเดียวกันเป๊ะ',
    example: '@aws-sdk/client-s3 + @aws-sdk/s3-request-presigner',
    chapterPath: '/chapter/03-storage-and-caching/01-s3-presigned-url-uploads',
  },
  {
    term: 'Upstash Redis',
    category: 'tool',
    summary:
      'Serverless Redis สำหรับทำ Cache-Aside ของรายการ Task (TTL 60 วินาที) พร้อมระบบ fallback กลับไปอ่าน PostgreSQL อัตโนมัติหาก Redis ล่มหรือหมดโควตา',
    example: 'tasks:{userId}:{queryHash}',
    chapterPath: '/chapter/03-storage-and-caching/02-redis-caching-patterns',
  },
  {
    term: 'Neon (Serverless PostgreSQL)',
    category: 'tool',
    summary:
      'PostgreSQL บนคลาวด์แบบ Free-Tier ที่มีทั้ง Pooled URL (PgBouncer สำหรับ query ปกติ) และ Direct URL (สำหรับรัน Prisma migration)',
    chapterPath: '/chapter/05-cloud-and-deployment/01-cloud-data-services',
  },
  {
    term: 'Render & Vercel',
    category: 'tool',
    summary:
      'Render ทำหน้าที่ build และรัน Docker container ของ Backend (api.tasks.katapat.dev) พร้อม health check ส่วน Vercel เสิร์ฟ React SPA (tasks.katapat.dev) ผ่าน Edge CDN ทั่วโลก',
    chapterPath: '/chapter/05-cloud-and-deployment/02-deploy-backend-render',
  },

  // Ports
  {
    term: 'Port 80 (Nginx Gateway)',
    category: 'port',
    summary:
      'พอร์ตหลักเมื่อรันระบบครบทั้ง 6 คอนเทนเนอร์ด้วย Docker Compose (เปิดผ่าน http://localhost โดยไม่ต้องใส่เลขพอร์ต)',
    example: 'http://localhost -> frontend, http://localhost/api -> backend',
    chapterPath: '/chapter/04-containers-and-nginx/03-docker-compose-local-parity',
  },
  {
    term: 'Port 5173 (Vite Dev Server)',
    category: 'port',
    summary: 'พอร์ตของ Vite dev server (Hot Reload) ระหว่างพัฒนา Frontend ในเครื่อง',
    example: 'http://localhost:5173',
    chapterPath: '/chapter/02-local-frontend/01-react-vite-tailwind-setup',
  },
  {
    term: 'Port 4000 (Express API)',
    category: 'port',
    summary:
      'พอร์ตของ Backend API ทั้งตอนรันตรงในเครื่องและภายในเครือข่าย Docker (http://backend:4000)',
    example: 'GET http://localhost:4000/api/health',
    chapterPath: '/chapter/01-local-backend/01-express-typescript-foundation',
  },
  {
    term: 'Port 5432 (PostgreSQL)',
    category: 'port',
    summary: 'พอร์ตมาตรฐานของคอนเทนเนอร์ PostgreSQL ในเครื่องสำหรับการพัฒนาและรัน migration',
    example: 'postgresql://postgres:postgres@localhost:5432/task_tracker',
    chapterPath: '/chapter/01-local-backend/02-prisma-and-postgresql',
  },
  {
    term: 'Port 6379 (Redis)',
    category: 'port',
    summary: 'พอร์ตมาตรฐานของคอนเทนเนอร์ Redis ในเครื่องสำหรับทดสอบ Cache-Aside',
    example: 'redis://localhost:6379',
    chapterPath: '/chapter/03-storage-and-caching/02-redis-caching-patterns',
  },
  {
    term: 'Ports 9000 / 9001 (MinIO S3 & Console)',
    category: 'port',
    summary:
      'พอร์ต 9000 ใช้รับส่ง S3 API (Presigned PUT/GET) ส่วนพอร์ต 9001 เปิดหน้าเว็บจัดการ Bucket ของ MinIO',
    example: 'http://localhost:9001',
    chapterPath: '/chapter/03-storage-and-caching/01-s3-presigned-url-uploads',
  },

  // Env Vars
  {
    term: 'DATABASE_URL & DIRECT_URL',
    category: 'env',
    summary:
      'Prisma ใช้ DATABASE_URL (Neon pooled) สำหรับ query ตอนรันจริง และใช้ DIRECT_URL (Neon direct) สำหรับรัน prisma migrate deploy',
    example: 'DATABASE_URL="postgresql://...pooler.neon.tech/neondb?sslmode=require"',
    chapterPath: '/chapter/05-cloud-and-deployment/01-cloud-data-services',
  },
  {
    term: 'JWT_SECRET & COOKIE_DOMAIN',
    category: 'env',
    summary:
      'JWT_SECRET ใช้เซ็น token ที่เก็บใน HttpOnly Cookie ส่วน COOKIE_DOMAIN=.katapat.dev ทำให้แชร์ session ระหว่าง tasks.katapat.dev และ api.tasks.katapat.dev แบบ Same-Site ได้อย่างปลอดภัย',
    example: 'COOKIE_DOMAIN=".katapat.dev"',
    chapterPath: '/chapter/01-local-backend/03-jwt-authentication',
  },
  {
    term: 'CORS_ORIGIN',
    category: 'env',
    summary:
      'Origin ของ Frontend ที่อนุญาตแบบเจาะจง (จำเป็นเมื่อเปิด credentials: true เพราะเบราว์เซอร์ห้ามใช้ wildcard "*" คู่กับ Cookie)',
    example: 'CORS_ORIGIN="https://tasks.katapat.dev"',
    chapterPath: '/chapter/05-cloud-and-deployment/03-deploy-frontend-vercel',
  },
  {
    term: 'S3_ENDPOINT / S3_BUCKET / S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY',
    category: 'env',
    summary:
      'ชุดค่าเชื่อมต่อ Object Storage ที่สลับระหว่าง MinIO ในเครื่องกับ Cloudflare R2 บนคลาวด์ได้ทันทีโดยไม่ต้องแก้โค้ดแม้แต่บรรทัดเดียว',
    example: 'S3_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com"',
    chapterPath: '/chapter/03-storage-and-caching/01-s3-presigned-url-uploads',
  },
  {
    term: 'REDIS_URL',
    category: 'env',
    summary:
      'URL เชื่อมต่อ Redis (redis:// ในเครื่อง หรือ rediss:// แบบ TLS บน Upstash) หากเว้นว่างหรือ Redis ล่ม ระบบจะสลับไปอ่าน PostgreSQL อัตโนมัติ',
    example: 'REDIS_URL="rediss://default:<token>@<host>.upstash.io:6379"',
    chapterPath: '/chapter/03-storage-and-caching/02-redis-caching-patterns',
  },
  {
    term: 'VITE_API_URL',
    category: 'env',
    summary:
      'ตัวแปรฝั่ง Frontend ที่ถูกฝังตอน build (ตั้งเป็นค่าว่าง "" เมื่ออยู่หลัง Nginx หรือตั้งเป็น https://api.tasks.katapat.dev บน Production)',
    example: 'VITE_API_URL="https://api.tasks.katapat.dev"',
    chapterPath: '/chapter/02-local-frontend/01-react-vite-tailwind-setup',
  },

  // Commands
  {
    term: 'docker compose up --build',
    category: 'command',
    summary:
      'สั่ง build image ของ frontend/backend และสตาร์ตครบทั้ง 6 เซอร์วิส (nginx, frontend, backend, postgres, redis, minio) ตามลำดับ health check',
    example: 'docker compose up --build -d && docker compose ps',
    chapterPath: '/chapter/04-containers-and-nginx/03-docker-compose-local-parity',
  },
  {
    term: 'docker compose logs -f backend',
    category: 'command',
    summary: 'ติดตามดู Structured JSON log (Pino) แบบเรียลไทม์จากคอนเทนเนอร์ Backend เพื่อไล่แก้บั๊ก',
    example: 'docker compose logs --tail=100 -f backend',
    chapterPath: '/chapter/04-containers-and-nginx/03-docker-compose-local-parity',
  },
  {
    term: 'npx prisma migrate dev --name <label>',
    category: 'command',
    summary: 'สร้างไฟล์ SQL migration และอัปเดตฐานข้อมูลในเครื่องระหว่างพัฒนา (ห้ามใช้บน Production)',
    example: 'npx prisma migrate dev --name init_schema',
    chapterPath: '/chapter/01-local-backend/02-prisma-and-postgresql',
  },
  {
    term: 'npx prisma migrate deploy',
    category: 'command',
    summary:
      'คำสั่งสำหรับ Production ที่รันไฟล์ migration ที่ยังไม่ได้อัปเดตอย่างปลอดภัยโดยไม่ถามโต้ตอบและไม่ล้างข้อมูลเดิม',
    example: 'npx prisma migrate deploy && node dist/server.js',
    chapterPath: '/chapter/05-cloud-and-deployment/02-deploy-backend-render',
  },
];
