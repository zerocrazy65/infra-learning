import type { GlossaryEntry } from '../types/playbook';

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  // Tools
  {
    term: 'Docker & Multi-Stage Builds',
    category: 'tool',
    summary:
      'Packages an app and runtime into an immutable container image; multi-stage builds compile TypeScript/Vite in a builder stage and copy only production artifacts into a slim non-root runtime image.',
    example: 'docker build -t task-tracker-backend ./backend',
    chapterPath: '/chapter/04-containers-and-nginx/01-docker-fundamentals-and-multistage',
  },
  {
    term: 'Nginx Reverse Proxy',
    category: 'tool',
    summary:
      'Single HTTP entry point in local Docker Compose that routes "/" to the frontend container and "/api" to the Express backend on the same origin, eliminating CORS during local container runs.',
    example: 'location /api/ { proxy_pass http://backend:4000; }',
    chapterPath: '/chapter/04-containers-and-nginx/02-nginx-reverse-proxy',
  },
  {
    term: 'Prisma ORM',
    category: 'tool',
    summary:
      'Type-safe PostgreSQL schema, migration engine, and query client. Use "prisma migrate dev" locally and "prisma migrate deploy" in production.',
    example: 'npx prisma migrate deploy',
    chapterPath: '/chapter/01-local-backend/02-prisma-and-postgresql',
  },
  {
    term: 'Cloudflare R2 & MinIO',
    category: 'tool',
    summary:
      'S3-compatible object storage for images and PDFs. MinIO runs locally in Docker Compose; Cloudflare R2 (zero egress fee) or Supabase Storage S3 runs in production via the exact same AWS SDK v3 client.',
    example: '@aws-sdk/client-s3 + @aws-sdk/s3-request-presigner',
    chapterPath: '/chapter/03-storage-and-caching/01-s3-presigned-url-uploads',
  },
  {
    term: 'Upstash Redis',
    category: 'tool',
    summary:
      'Serverless Redis for Cache-Aside task list caching (60s TTL) with automatic fallback to PostgreSQL if Redis is unreachable.',
    example: 'tasks:{userId}:{queryHash}',
    chapterPath: '/chapter/03-storage-and-caching/02-redis-caching-patterns',
  },
  {
    term: 'Neon (Serverless PostgreSQL)',
    category: 'tool',
    summary:
      'Managed free-tier PostgreSQL exposing both a pooled connection string (PgBouncer for runtime queries) and a direct connection string (for Prisma schema migrations).',
    chapterPath: '/chapter/05-cloud-and-deployment/01-cloud-data-services',
  },
  {
    term: 'Render & Vercel',
    category: 'tool',
    summary:
      'Render builds and hosts the backend Docker container (api.tasks.katapat.dev) with health checks; Vercel serves the Vite React SPA (tasks.katapat.dev) from global edge.',
    chapterPath: '/chapter/05-cloud-and-deployment/02-deploy-backend-render',
  },

  // Ports
  {
    term: 'Port 80 (Nginx Gateway)',
    category: 'port',
    summary:
      'Public local entry point when running the full 6-service Docker Compose stack (http://localhost).',
    example: 'http://localhost -> frontend, http://localhost/api -> backend',
    chapterPath: '/chapter/04-containers-and-nginx/03-docker-compose-local-parity',
  },
  {
    term: 'Port 5173 (Vite Dev Server)',
    category: 'port',
    summary:
      'Local hot-reload frontend dev server during Phase 4 application development.',
    example: 'http://localhost:5173',
    chapterPath: '/chapter/02-local-frontend/01-react-vite-tailwind-setup',
  },
  {
    term: 'Port 4000 (Express API)',
    category: 'port',
    summary:
      'Backend HTTP API port both locally and inside Docker networking (http://backend:4000).',
    example: 'GET http://localhost:4000/api/health',
    chapterPath: '/chapter/01-local-backend/01-express-typescript-foundation',
  },
  {
    term: 'Port 5432 (PostgreSQL)',
    category: 'port',
    summary: 'Local PostgreSQL container port for Prisma development and migrations.',
    example: 'postgresql://postgres:postgres@localhost:5432/task_tracker',
    chapterPath: '/chapter/01-local-backend/02-prisma-and-postgresql',
  },
  {
    term: 'Port 6379 (Redis)',
    category: 'port',
    summary: 'Local Redis container port for Cache-Aside caching tests.',
    example: 'redis://localhost:6379',
    chapterPath: '/chapter/03-storage-and-caching/02-redis-caching-patterns',
  },
  {
    term: 'Ports 9000 / 9001 (MinIO S3 & Console)',
    category: 'port',
    summary:
      'Port 9000 serves the S3-compatible API; port 9001 opens the MinIO web admin console.',
    example: 'http://localhost:9001',
    chapterPath: '/chapter/03-storage-and-caching/01-s3-presigned-url-uploads',
  },

  // Env Vars
  {
    term: 'DATABASE_URL & DIRECT_URL',
    category: 'env',
    summary:
      'Prisma uses DATABASE_URL (Neon pooled) for runtime queries and DIRECT_URL (Neon unpooled) for prisma migrate deploy.',
    example: 'DATABASE_URL="postgresql://...pooler.neon.tech/neondb?sslmode=require"',
    chapterPath: '/chapter/05-cloud-and-deployment/01-cloud-data-services',
  },
  {
    term: 'JWT_SECRET & COOKIE_DOMAIN',
    category: 'env',
    summary:
      'JWT_SECRET signs access tokens stored inside HttpOnly cookies; COOKIE_DOMAIN=.katapat.dev shares the session cookie across tasks.katapat.dev and api.tasks.katapat.dev.',
    example: 'COOKIE_DOMAIN=".katapat.dev"',
    chapterPath: '/chapter/01-local-backend/03-jwt-authentication',
  },
  {
    term: 'CORS_ORIGIN',
    category: 'env',
    summary:
      'Exact allowed frontend origin required when Express CORS runs with credentials: true (wildcard "*" is invalid with cookies).',
    example: 'CORS_ORIGIN="https://tasks.katapat.dev"',
    chapterPath: '/chapter/05-cloud-and-deployment/03-deploy-frontend-vercel',
  },
  {
    term: 'S3_ENDPOINT / S3_BUCKET / S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY',
    category: 'env',
    summary:
      'Object storage credentials that switch seamlessly between local MinIO and cloud Cloudflare R2 without changing a single line of code.',
    example: 'S3_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com"',
    chapterPath: '/chapter/03-storage-and-caching/01-s3-presigned-url-uploads',
  },
  {
    term: 'REDIS_URL',
    category: 'env',
    summary:
      'Optional Redis connection string (redis:// locally or rediss:// TLS on Upstash). Backend gracefully degrades to PostgreSQL if omitted or offline.',
    example: 'REDIS_URL="rediss://default:<token>@<host>.upstash.io:6379"',
    chapterPath: '/chapter/03-storage-and-caching/02-redis-caching-patterns',
  },
  {
    term: 'VITE_API_URL',
    category: 'env',
    summary:
      'Build-time frontend env var pointing to the API origin (empty string behind Nginx same-origin or https://api.tasks.katapat.dev in production).',
    example: 'VITE_API_URL="https://api.tasks.katapat.dev"',
    chapterPath: '/chapter/02-local-frontend/01-react-vite-tailwind-setup',
  },

  // Commands
  {
    term: 'docker compose up --build',
    category: 'command',
    summary:
      'Builds frontend/backend images and starts all 6 services (nginx, frontend, backend, postgres, redis, minio) with health checks.',
    example: 'docker compose up --build -d && docker compose ps',
    chapterPath: '/chapter/04-containers-and-nginx/03-docker-compose-local-parity',
  },
  {
    term: 'docker compose logs -f backend',
    category: 'command',
    summary: 'Streams live structured Pino logs from the backend container for debugging.',
    example: 'docker compose logs --tail=100 -f backend',
    chapterPath: '/chapter/04-containers-and-nginx/03-docker-compose-local-parity',
  },
  {
    term: 'npx prisma migrate dev --name <label>',
    category: 'command',
    summary: 'Generates SQL migration files and updates the local database during development.',
    example: 'npx prisma migrate dev --name init_task_schema',
    chapterPath: '/chapter/01-local-backend/02-prisma-and-postgresql',
  },
  {
    term: 'npx prisma migrate deploy',
    category: 'command',
    summary:
      'Non-interactive production command that applies pending SQL migrations safely inside Render / Docker startup.',
    example: 'npx prisma migrate deploy && node dist/server.js',
    chapterPath: '/chapter/05-cloud-and-deployment/02-deploy-backend-render',
  },
];
