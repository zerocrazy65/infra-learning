---
id: "00-01"
module: "00-roadmap"
moduleTitle: "Roadmap & Architecture"
order: 1
title: "System Architecture & Free-Tier Blueprint"
subtitle: "How Local Docker Parity maps cleanly to Free-Tier Cloud with *.katapat.dev"
estimatedMinutes: 25
difficulty: "beginner"
tools: ["Docker", "Nginx", "Vercel", "Render", "Neon", "Upstash", "Cloudflare R2"]
diagram: "system-topology"
checklist:
  - "Trace a full HTTP request path in Local Docker Compose (Browser -> Nginx -> Frontend/Backend -> Data)"
  - "Trace a full HTTP request path in Production (tasks.katapat.dev -> api.tasks.katapat.dev -> Neon/Upstash/R2)"
  - "Understand why Local uses Nginx Reverse Proxy while Production uses Managed Cloud Edge"
  - "Review free-tier limits (Render 512MB/cold start, R2 card policy + Supabase Storage fallback)"
---

## Why This Matters

Most junior portfolio apps stop at `npm run dev` on `localhost`. Hiring managers interviewing for **Junior Full-Stack Developer** roles rarely struggle to find candidates who can write a React form—they look for engineers who understand **how requests travel across networks, how state lives outside containers, how secrets stay safe, and why production behaves differently from local development**.

In this Playbook, you will build **Personal Task & File Tracker** (`apps/task-tracker`) twice in spirit, once in code:

1. **Local Parity Mode (Docker Compose):** Six containers (`nginx`, `frontend`, `backend`, `postgres`, `redis`, `minio`) running offline on your laptop behind a single Nginx Reverse Proxy on `http://localhost`.
2. **Production Cloud Mode (100% Free Tier + `*.katapat.dev`):** The **exact same application code** deployed to **Vercel** (`tasks.katapat.dev`) and **Render** (`api.tasks.katapat.dev`), talking to **Neon** (PostgreSQL), **Upstash** (Redis), and **Cloudflare R2** (S3-compatible object storage)—switched **solely through environment variables**.

> [!TIP]
> Treating backing services (database, cache, object storage) as interchangeable resources attached via `.env` URLs is Principle IV of the **12-Factor App**. Mentioning this in an interview immediately signals production maturity.

## Tools & Core Concepts

| Layer | Local (Docker Compose) | Production (Free Tier) | Role |
|---|---|---|---|
| **Edge / Gateway** | Nginx (`:80`) | Vercel Edge + Render Proxy (TLS) | Routes browser traffic, serves static assets, terminates HTTPS |
| **Frontend** | React + Vite built into Nginx container | Vercel (`tasks.katapat.dev`) | Single-Page Application (SPA) |
| **Backend API** | Node.js + Express + TS + Prisma (`:4000`) | Render Docker (`api.tasks.katapat.dev`) | Stateless REST API, JWT cookies, presigned URLs |
| **Relational DB** | PostgreSQL 16 container (`:5432`) | Neon Serverless PostgreSQL | Source of truth for `User`, `Task`, `Attachment` |
| **Cache** | Redis 7 container (`:6379`) | Upstash Redis (TLS) | Cache-Aside layer (`60s` TTL) with graceful fallback |
| **Object Storage** | MinIO (`:9000` / `:9001`) | Cloudflare R2 *(or Supabase Storage S3)* | Private bucket for image/PDF attachments via Presigned URLs |
| **CI/CD** | Local `vitest` & `docker build` | GitHub Actions | Automated lint, `tsc --noEmit`, Vitest, and Docker build check |

### Key Architectural Decisions Fixed Across This Playbook

- **Authentication (`HttpOnly` Cookie):** JWT tokens are stored in `HttpOnly; Secure; SameSite=Lax` cookies rather than `localStorage`. Because both `tasks.katapat.dev` and `api.tasks.katapat.dev` share the same root domain (`katapat.dev`), setting `Domain=.katapat.dev` enables secure Same-Site cookie sharing without third-party cookie blocking.
- **Direct File Uploads (Presigned URLs):** Files never pass through Express memory. Express signs a short-lived S3 `PUT` URL, and the browser uploads directly to MinIO/R2. This protects Render's 512 MB RAM ceiling.
- **Stateless Containers:** Containers hold zero persistent user data; destroying and recreating a container never loses a task or file.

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

## Step-by-Step Build Guide

Use this 7-module roadmap in order. Every chapter maps directly to files inside `apps/task-tracker/`:

1. **Module 00 — Roadmap:** Verify tools, create free-tier accounts, and understand the monorepo layout.
2. **Module 01 — Local Backend:** Build Express + TypeScript, Zod fail-fast config, Prisma schema, `HttpOnly` Cookie JWT auth, Task CRUD, and Vitest + Supertest tests.
3. **Module 02 — Local Frontend:** Build React + Vite + Tailwind UI with `credentials: 'include'`, protected routes, task filters, file upload UX, and Render cold-start feedback.
4. **Module 03 — Storage & Caching:** Wire `@aws-sdk/client-s3` Presigned PUT/GET against local MinIO and Redis Cache-Aside with automatic fallback.
5. **Module 04 — Containers & Nginx:** Write multi-stage non-root Dockerfiles, configure Nginx Reverse Proxy (`/` and `/api`), and run all 6 containers via `docker-compose.yml`.
6. **Module 05 — Cloud & Deployment:** Provision Neon, Upstash, and R2; deploy Backend Docker to Render (`api.tasks.katapat.dev`) and Frontend to Vercel (`tasks.katapat.dev`).
7. **Module 06 — CI/CD & Interviews:** Enable GitHub Actions CI, complete the production smoke checklist, write a standout `README.md`, and rehearse 60-second interview answers.

## Verification Checkpoint

Before moving to Chapter `00-02`, confirm you can answer these three checks aloud without looking back:

1. Which two components hold **persistent state** in `apps/task-tracker`? *(Answer: PostgreSQL for relational records, Object Storage for file binaries; Redis is ephemeral cache.)*
2. Why does Local Docker Compose use Nginx on port `80` while Production does not deploy that `nginx.conf`? *(Answer: Locally Nginx unifies `/` and `/api` on one origin to teach reverse proxying; in production Vercel and Render provide managed edge routing and TLS.)*
3. Why does owning `*.katapat.dev` make `HttpOnly` cookies cleaner than default `*.vercel.app` + `*.onrender.com`? *(Answer: Same root eTLD+1 lets browsers treat requests as Same-Site with `SameSite=Lax`, avoiding Safari/Chrome third-party cookie blocking.)*

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Cloudflare R2 requires a payment card on file** even though its Free Tier includes 10 GB storage and zero egress fees. If you do not want to attach a card, Chapter `05-01` includes an identical S3-compatible fallback using **Supabase Storage**—zero code changes required.

> [!WARNING]
> **Render Free Tier spins down after 15 minutes of inactivity.** Your first request after idle takes 30–50 seconds ("Cold Start"). Always include `GET /api/health` and a clear waking-up state in the React UI rather than letting the screen appear frozen.

## Interview Deep-Dive

### Q: Walk me through the architecture of your Personal Task & File Tracker.
Start from the user's browser and move outward in 45 seconds: "It is a stateless full-stack TypeScript app with React/Vite on Vercel (`tasks.katapat.dev`) and an Express/Prisma Docker container on Render (`api.tasks.katapat.dev`). Authentication uses JWT inside `HttpOnly; SameSite=Lax` cookies scoped to `.katapat.dev`. Tasks and attachment metadata live in Neon PostgreSQL, hot task list queries use Upstash Redis with a 60-second Cache-Aside TTL and automatic database fallback, and image/PDF uploads go directly from the browser to a private Cloudflare R2 bucket via S3 Presigned URLs so binary payloads never touch the API server's RAM. Locally, the entire stack runs identically in 6 Docker Compose containers behind an Nginx reverse proxy using MinIO for S3 parity."

### Q: Why did you run Postgres, Redis, and MinIO locally in Docker instead of connecting straight to cloud services during development?
"Local Docker parity gives fast offline development, isolated test data that can be wiped cleanly, and zero risk of accidentally mutating production data. More importantly, switching between local containers and Neon/Upstash/R2 by changing only `.env` variables proves the application has clean infrastructure boundaries and zero cloud vendor lock-in."
