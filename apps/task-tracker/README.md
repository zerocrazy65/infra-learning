# Personal Task & File Tracker

A production-ready full-stack portfolio application engineered to demonstrate **Docker, Nginx Reverse Proxy, S3 Presigned URLs, Redis Cache-Aside, Cloud Deployment, and GitHub Actions CI/CD** — running on **100% free-tier infrastructure** with full local-to-cloud parity.

- **Live App:** https://tasks.katapat.dev
- **API Health Check:** https://api.tasks.katapat.dev/api/health

---

## Architecture

### Production Cloud (Free-Tier + `*.katapat.dev`)

```mermaid
flowchart LR
  Browser["Browser (tasks.katapat.dev)"]
  Vercel["Vercel Edge (React SPA)"]
  Render["Render Docker (Express API)"]
  Neon["Neon PostgreSQL"]
  Upstash["Upstash Redis"]
  R2["Cloudflare R2 (Private Bucket)"]

  Browser -->|HTTPS GET /| Vercel
  Browser -->|HTTPS /api/* + HttpOnly Cookie| Render
  Browser -->|Direct Presigned PUT/GET| R2
  Render --> Neon
  Render -.->|Optional Cache| Upstash
  Render -->|Sign URLs via AWS SDK| R2
```

### Local vs. Production Parity (12-Factor `.env` Switching)

The exact same codebase runs offline in Docker Compose and in production on managed cloud services — switching infrastructure solely through environment variables.

| Layer | Local (`docker compose`) | Production (Free Tier) | Responsibility |
|---|---|---|---|
| **Edge / Proxy** | Nginx (`:80`) | Vercel Edge + Render Proxy (TLS) | Routing, static serving, HTTPS, `X-Forwarded-For` |
| **Frontend** | React + Vite in Nginx container | Vercel (`tasks.katapat.dev`) | Single-Page Application (SPA) |
| **Backend API** | Express + TypeScript + Prisma (`:4000`) | Render Docker (`api.tasks.katapat.dev`) | Stateless REST API, JWT cookies, S3 URL signing |
| **Database** | PostgreSQL 16 (`:5432`) | Neon Serverless PostgreSQL | `User`, `Task`, `Attachment` tables |
| **Cache** | Redis 7 (`:6379`) | Upstash Redis (TLS) | Cache-Aside (`60s` TTL) with automatic fallback |
| **Object Storage** | MinIO (`:9000` / `:9001`) | Cloudflare R2 | Private bucket for image/PDF attachments |
| **CI/CD** | Local `vitest` & `docker build` | GitHub Actions | Typecheck, unit/integration tests, Dockerfile verification |

---

## Key Infrastructure Highlights & Engineering Trade-offs

- **`HttpOnly` Same-Site Cookies over Custom Domain:** JWTs are stored in `HttpOnly; Secure; SameSite=Lax` cookies (`Domain=.katapat.dev`) instead of `localStorage` to prevent XSS token theft while avoiding third-party cookie blocking between `tasks.katapat.dev` and `api.tasks.katapat.dev`.
- **Direct-to-R2 Presigned Uploads (Zero Backend File Buffering):** Express validates MIME type (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`) and size (`<= 5 MB`), then signs short-lived Presigned `PUT`/`GET` URLs. Binary uploads flow directly from the browser to a **private** R2 bucket without passing through Express RAM — critical for staying within Render's 512 MB free-tier memory limit.
- **Resilient Cache-Aside Redis:** `GET /api/tasks` caches per-user query results (`tasks:{userId}:{queryHash}`, `60s` TTL), invalidates keys non-blockingly with `SCAN` (never `KEYS`) on mutations, and degrades gracefully to PostgreSQL if Redis is unreachable (`GET /api/health` reports `redis: "degraded"` while keeping the API alive).
- **Stateless Multi-Stage Non-Root Containers:** Both backend (`USER node`) and frontend (`USER nginx`) use multi-stage Alpine Dockerfiles with `npm ci`, `.dockerignore`, and `prisma migrate deploy` on boot. Zero persistent state lives inside containers, enabling horizontal scaling.
- **Security & Observability:** Fail-fast `zod` environment & payload validation, `helmet` security headers, `express-rate-limit` with `trust proxy`, strict IDOR ownership checks on tasks/attachments, structured JSON logging (`pino`), and a live `/api/health` endpoint.
- **Free-Tier Cold Start Handling:** Render's free tier spins down after 15 minutes of inactivity; the frontend detects slow initial responses and displays a clear server wake-up state instead of failing silently.

---

## Run Locally (Full 6-Container Stack)

Requires **Docker Desktop** (or Docker Engine + Compose v2).

```bash
cd apps/task-tracker
cp .env.example .env
docker compose up --build
```

- **App (via Nginx Reverse Proxy):** http://localhost
- **API Health:** http://localhost/api/health
- **MinIO Console:** http://localhost:9001 (`minioadmin` / `minioadmin123`)

Stop and clean up volumes:

```bash
docker compose down -v
```

### Standalone Development (Without Compose)

Configure separate service env files from their templates:

```bash
# Backend (Express + Prisma)
cd apps/task-tracker/backend
cp .env.example .env
npm ci
npx prisma generate
npx prisma migrate dev
npm run dev

# Frontend (React + Vite)
cd apps/task-tracker/frontend
cp .env.example .env
npm ci
npm run dev
```

---

## API Overview

| Group | Endpoints |
|---|---|
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| **Tasks** | `GET /api/tasks` *(filter, pagination, Redis cached)*, `POST /api/tasks`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id` |
| **Attachments** | `POST /api/uploads/presign`, `POST /api/tasks/:id/attachments`, `GET /api/attachments/:id/download`, `DELETE /api/attachments/:id` |

---

## Testing & CI/CD

Every push and pull request to `main` triggers **GitHub Actions** ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)) running 4 jobs:

1. **`task-tracker-backend`** — `npm ci`, `npx prisma generate`, `tsc --noEmit`, `vitest run` (Supertest), `tsc` build
2. **`task-tracker-frontend`** — `npm ci`, `tsc --noEmit`, `vitest run` (Testing Library), `vite build`
3. **`docker-build`** — Verifies both `backend/Dockerfile` and `frontend/Dockerfile` build cleanly on `linux/amd64` with Buildx GHA cache (`push: false`)
4. **`playbook`** — Typechecks, tests, and builds the companion build playbook
