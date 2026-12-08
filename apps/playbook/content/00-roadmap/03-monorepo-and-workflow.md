---
id: "00-03"
module: "00-roadmap"
moduleTitle: "Roadmap & Architecture"
order: 3
title: "Monorepo Layout, Secrets & 12-Factor Workflow"
subtitle: "Understand apps/task-tracker folder anatomy, .env boundaries, and Git discipline"
estimatedMinutes: 20
difficulty: "beginner"
tools: ["Git", ".env", "Monorepo", "12-Factor App"]
checklist:
  - "Inspect the pre-scaffolded apps/task-tracker directory layout"
  - "Understand the difference between .env (secret, gitignored) and .env.example (committed template)"
  - "Understand why backend separates routes, controllers, services, middleware, and config"
  - "Create apps/task-tracker/.env.example with every shared environment variable documented"
---

## Why This Matters

Clean project structure is not about aesthetics—it makes Docker build contexts smaller, keeps frontend secrets separate from backend secrets, and allows Vercel (`apps/task-tracker/frontend`) and Render (`apps/task-tracker/backend`) to deploy independently from the same Git repository without colliding.

## Tools & Core Concepts

- **Monorepo (`apps/task-tracker/`):** Keeps `frontend/`, `backend/`, `nginx/`, and `docker-compose.yml` versioned together so API contract changes and frontend updates stay atomic in one PR.
- **Layered Backend Architecture:**
  - `config/` — startup clients (`env.ts`, `prisma.ts`, `redis.ts`, `s3.ts`)
  - `middleware/` — cross-cutting concerns (`auth`, `validate`, `error`)
  - `routes/` — HTTP path & middleware wiring
  - `controllers/` — HTTP request/response translation (`req`, `res`, cookies, status codes)
  - `services/` — pure business logic & data access (testable without Express)
- **`.env` vs `.env.example`:** Real credentials live only in `.env` (gitignored) and cloud dashboards. `.env.example` commits the exact key names and safe placeholder values so anyone cloning the repo knows what is required.

## Step-by-Step Build Guide

### 1. Inspect Your Pre-Scaffolded Workspace

From the repository root, inspect `apps/task-tracker/`:

```bash
find apps/task-tracker -maxdepth 3 | sort
```

You will see three clean top-level zones:

```text
apps/task-tracker/
├── docker-compose.yml     # Orchestrates all 6 local containers
├── .env.example           # Shared Compose env template
├── nginx/
│   └── nginx.conf         # Local reverse proxy (/ and /api)
├── backend/               # Independent Node/Express/Prisma package (Render root dir)
└── frontend/              # Independent React/Vite/Tailwind package (Vercel root dir)
```

### 2. Define the Root `.env.example` Template

When you begin Phase 4, populate `apps/task-tracker/.env.example` first so every service agrees on variable names:

```bash
# apps/task-tracker/.env.example
NODE_ENV=development
PORT=4000

# PostgreSQL (Local Compose vs Neon)
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=task_tracker
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/task_tracker?schema=public
DIRECT_URL=postgresql://postgres:postgres@localhost:5432/task_tracker?schema=public

# Auth & Cookies
JWT_SECRET=replace-with-at-least-32-random-characters
JWT_EXPIRES_IN=7d
COOKIE_NAME=task_tracker_token
COOKIE_DOMAIN=
CORS_ORIGIN=http://localhost:5173

# Redis (Local Compose vs Upstash)
REDIS_URL=redis://localhost:6379

# S3 Object Storage (Local MinIO vs Cloudflare R2)
S3_REGION=auto
S3_ENDPOINT=http://localhost:9000
S3_PUBLIC_ENDPOINT=http://localhost:9000
S3_BUCKET=task-attachments
S3_ACCESS_KEY_ID=minioadmin
S3_SECRET_ACCESS_KEY=minioadmin123
S3_FORCE_PATH_STYLE=true

# Frontend
VITE_API_URL=http://localhost:4000
```

> [!WARNING]
> Notice why there are **two** S3 endpoint vars (`S3_ENDPOINT` and `S3_PUBLIC_ENDPOINT`): inside Docker Compose, the backend reaches MinIO at `http://minio:9000`, whereas your **browser** uploading via a Presigned URL cannot resolve the Docker hostname `minio`—it must hit `http://localhost:9000`! In Cloudflare R2 production, both use the same R2 endpoint.

### 3. Follow Clean Git Discipline

Make small, atomic commits at the end of each chapter using Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`), and **never** stage `.env`:

```bash
git check-ignore -v apps/task-tracker/.env
```

## Verification Checkpoint

Confirm `.gitignore` ignores `.env` files at any nesting depth:

```bash
git check-ignore -v apps/task-tracker/backend/.env
```

Expected: Output points to `.gitignore` matching `.env`.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Putting secrets into `VITE_*` variables:** Anything prefixed with `VITE_` is statically baked into the browser JavaScript bundle by Vite and is visible to anyone inspecting DevTools. **Never** put `DATABASE_URL`, `JWT_SECRET`, or `S3_SECRET_ACCESS_KEY` in `frontend/.env`.

> [!TIP]
> Generate a strong local/production `JWT_SECRET` in one command: `openssl rand -hex 32`.

## Interview Deep-Dive

### Q: Why keep `frontend/` and `backend/` in a monorepo instead of two separate Git repositories?
"For a small full-stack team or solo portfolio project, a monorepo keeps API contract changes, Prisma schema updates, Docker Compose orchestration, and CI workflows synchronized in single atomic commits. Because `frontend/` and `backend/` each have their own `package.json` and `Dockerfile`, Vercel and Render can still deploy them independently by setting each platform's Root Directory."

### Q: What happens if someone accidentally commits a `.env` file to GitHub?
"Simply deleting the file in a follow-up commit is not enough because the secret remains permanently in Git history. You must immediately **rotate every exposed credential** (DB password, JWT secret, S3 keys), then optionally purge the file from history with `git filter-repo`."
