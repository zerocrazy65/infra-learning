---
id: "06-02"
module: "06-cicd-and-interviews"
moduleTitle: "CI/CD & Interview Prep"
order: 19
title: "Production Readiness Audit & Portfolio README Blueprint"
subtitle: "Final end-to-end smoke tests, security audit, and an interview-winning README.md"
estimatedMinutes: 25
difficulty: "beginner"
tools: ["Security Audit", "Smoke Testing", "README.md", "Mermaid"]
checklist:
  - "Run the full Production Smoke Test across auth, CRUD, R2 uploads, Redis cache, and health check"
  - "Complete the Security & Secrets Audit (zero leaked .env, non-root containers, private bucket, rate limits)"
  - "Write apps/task-tracker/README.md with live URLs, Mermaid architecture diagram, and architectural trade-offs"
  - "Confirm GitHub Actions CI badge is green on main"
---

## Why This Matters

A recruiter or engineering manager typically spends **60 to 90 seconds** scanning a GitHub repository before deciding whether to interview you. A clean `README.md` with a crisp architecture diagram, live demo URL (`https://tasks.katapat.dev`), local 1-command Docker Compose startup, and an explicit **"Engineering Trade-offs & Free-Tier Decisions"** section instantly differentiates you from generic tutorial repos.

## Tools & Core Concepts

- **End-to-End Production Smoke Test:** Proves every real integration works together in the wild (DNS + TLS + Cookies + DB + Redis + R2 + Render + Vercel).
- **Security Hygiene Checklist:** Verifies OWASP basics (no exposed secrets, private S3 bucket, IDOR ownership checks, `HttpOnly` cookies, `helmet`, rate limits, non-root Docker user).
- **Portfolio README Formula:** What it does → Live Link → Architecture Diagram → Key Infrastructure Decisions (the *why*) → Run Locally in 1 Command → Testing & CI.

## Step-by-Step Build Guide

### 1. Run the Complete Production Smoke Test

Test every single flow on `https://tasks.katapat.dev`:

1. **Cold Start UX:** Open after >15 min idle → verify the waking-up banner appears gracefully and resolves once Render boots.
2. **Auth & Cookie Security:** Register → check DevTools Cookies (`HttpOnly=✓`, `Secure=✓`, `SameSite=Lax`, `Domain=.katapat.dev`) → refresh → logout → confirm `/api/auth/me` returns `401`.
3. **Task CRUD + Pagination:** Create 3 tasks, filter by `IN_PROGRESS`, edit priority, reload → persists in Neon PostgreSQL.
4. **Redis Cache-Aside:** Check `X-Cache: MISS` → `X-Cache: HIT` on repeated `GET /api/tasks`, then create a task and confirm cache invalidates cleanly (`MISS` with fresh list).
5. **Private S3 Presigned Uploads:** Upload a `.png` and a `.pdf` (verify direct `PUT` to R2), try a `>5 MB` file (verify rejected), download via Presigned `GET`, delete attachment (verify removed from R2 & DB).
6. **Health Endpoint:** `curl https://api.tasks.katapat.dev/api/health` → `200 OK` with `"db":"ok","redis":"ok"`.

### 2. Run the Security & Repo Audit

```bash
# Confirm zero .env files are tracked in git
git ls-files | grep -E '(^|/)\.env($|\.)' | grep -v '\.example$'

# Confirm Docker images run as non-root
docker run --rm --entrypoint id task-tracker-backend
```

Expected: First command returns **nothing**; second command returns `uid=1000(node)`.

### 3. Author `apps/task-tracker/README.md`

Include these exact sections in `apps/task-tracker/README.md`:

```markdown
# Personal Task & File Tracker

Production-ready full-stack portfolio project built to demonstrate **Docker, Nginx Reverse Proxy, S3 Presigned URLs, Redis Caching, Cloud Deployment, and CI/CD** on 100% free-tier infrastructure.

- **Live App:** https://tasks.katapat.dev
- **API Health:** https://api.tasks.katapat.dev/api/health

## Architecture
*(Embed the Mermaid diagram from Chapter 00-01 showing Vercel -> Render -> Neon / Upstash / Cloudflare R2)*

## Key Infrastructure Highlights
- **HttpOnly Same-Site Cookies:** Shared securely across `tasks.katapat.dev` and `api.tasks.katapat.dev` (`Domain=.katapat.dev; SameSite=Lax; Secure`).
- **Direct-to-R2 Presigned Uploads:** Private bucket with 5 MB & MIME validation; binary traffic bypasses Express RAM.
- **Resilient Cache-Aside Redis:** 60s TTL on `GET /api/tasks` with `SCAN`-based write invalidation and automatic PostgreSQL fallback.
- **Local Production Parity:** One-command 6-service Docker Compose (`nginx`, `frontend`, `backend`, `postgres`, `redis`, `minio`) switching to Cloud strictly via `.env`.
- **Multi-Stage Non-Root Dockerfiles + GitHub Actions CI:** Automated `tsc --noEmit`, Vitest, and Docker build checks on every push.

## Run Locally (Full 6-Container Stack)
```bash
cp .env.example .env
docker compose up --build
# Open http://localhost
```
```

## Verification Checkpoint

Have a friend (or open your phone on cellular data, not Wi-Fi!) open `https://tasks.katapat.dev` and verify they can register, create a task, upload a photo, and view it cleanly.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Leaving demo credentials broken after a DB wipe:** Keep a clean demo account seeded (or make registration 1-step with clear validation) so interviewers testing your live app never hit friction.

> [!TIP]
> Pin `infra-learning` on your GitHub profile and add descriptive repo topics: `docker`, `nginx`, `postgresql`, `prisma`, `redis`, `cloudflare-r2`, `github-actions`, `typescript`.

## Interview Deep-Dive

### Q: If your portfolio project suddenly got 10,000 daily active users, what would break first and how would you scale it?
"First, Render's free tier (512 MB RAM, 0.1 CPU, sleep after 15m) and Upstash's 10k/day command limit would bottleneck—upgrading to an always-on container with horizontal replicas works immediately because our Express API is **100% stateless** (JWT cookies + external Postgres/Redis/R2). Next, Neon's pooled connections scale well, and Cloudflare R2 scales virtually infinitely with zero egress fees since uploads/downloads bypass our API server."

### Q: What monitoring or observability would you add next for real production operations?
"We already emit structured JSON logs with `pino` and expose `/api/health`. Next, I would add an external uptime monitor (like UptimeRobot or Better Stack) pinging `/api/health`, Sentry for uncaught frontend/backend exception tracking, and OpenTelemetry traces to measure slow Prisma or Redis spans."
