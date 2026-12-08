---
id: "06-03"
module: "06-cicd-and-interviews"
moduleTitle: "CI/CD & Interview Prep"
order: 20
title: "Junior Full-Stack Infra & DevOps Interview Playbook"
subtitle: "Structured 60-second answers covering Docker, Nginx, Auth, S3, Redis, Cloud, and CI/CD"
estimatedMinutes: 35
difficulty: "advanced"
tools: ["System Design", "Docker", "Nginx", "PostgreSQL", "Redis", "S3/R2", "CI/CD"]
checklist:
  - "Practice delivering your 60-second full architecture pitch aloud without notes"
  - "Rehearse every Docker, Nginx, and Networking Q&A below using the Problem -> Solution -> Trade-off frame"
  - "Rehearse Auth (HttpOnly Cookie + CORS), Presigned URLs, Redis Cache-Aside, and CI/CD Q&As"
  - "Prepare 2 real debugging stories you encountered while building apps/task-tracker"
---

## Why This Matters

Knowing how to build infrastructure is half the battle; **explaining the "why" concisely under interview pressure** is what gets the offer. Use the **3-Part Senior-Style Answer Frame** for every question:
1. **Direct Answer (1 sentence):** State the core concept cleanly.
2. **How We Applied It (2 sentences):** Point to your exact implementation in `apps/task-tracker`.
3. **Trade-off / Edge Case (1 sentence):** Mention one limitation or how you'd evolve it at scale.

## Tools & Core Concepts

Review these 6 high-frequency Junior/Mid Full-Stack interview pillars:
- **Containerization:** Image vs Container, multi-stage builds, layer caching, non-root `USER`, `.dockerignore`, Docker bridge DNS, named volumes.
- **Networking & Edge:** Reverse proxy (`nginx.conf`), `X-Forwarded-For` + `trust proxy`, Same-Origin vs CORS, DNS CNAME + TLS termination.
- **Auth & Security:** `HttpOnly` Cookie vs `localStorage`, `SameSite=Lax`, `Domain=.katapat.dev`, IDOR prevention, Zod fail-fast env validation, `helmet` + rate limiting.
- **Storage & Data:** Presigned PUT/GET URLs vs backend proxy, private buckets + R2 CORS, Prisma `migrate dev` vs `migrate deploy`, Neon pooled vs direct URLs.
- **Caching & Reliability:** Redis Cache-Aside, `SCAN` invalidation vs `KEYS`, TTL safety net, graceful degradation, `/api/health` readiness checks.
- **CI/CD:** Deterministic `npm ci`, typecheck + Vitest + Docker build verification in GitHub Actions, zero-downtime deploy flow.

## Step-by-Step Build Guide

### Your 3-Day Interview Rehearsal Routine

1. **Day 1 — Whiteboard the Topology:** Draw the Local 6-Container Compose diagram and the Production Cloud diagram (`tasks.katapat.dev` → `api.tasks.katapat.dev` → Neon/Upstash/R2) from memory in under 3 minutes.
2. **Day 2 — Drill the Q&A Bank Below:** Click through every collapsible question in `## Interview Deep-Dive` below—say your answer out loud *before* expanding the model answer.
3. **Day 3 — Prepare Your "Hardest Bug" Story:** Pick one real bug you fixed (e.g., S3 `SignatureDoesNotMatch` between `minio:9000` and `localhost:9000`, or Nginx stripping `/api/`, or cross-domain cookie behavior) and summarize: *Symptom → How I diagnosed it (logs/DevTools/curl) → Root cause → Permanent fix.*

## Verification Checkpoint

Record a 60-second voice memo explaining `apps/task-tracker`'s architecture from browser to database and back. Listen to it:
- Did you explain **why** you chose Presigned URLs, `HttpOnly` cookies on `.katapat.dev`, Redis graceful fallback, and multi-stage Dockerfiles?
- Could you explain Local Nginx vs Production Vercel/Render without hesitation?

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Answering "I just followed a tutorial" or "Docker makes it faster":** Docker does not magically make Node.js execute faster—Docker provides **reproducible packaging, environment parity, and process isolation**. Be precise with every claim!

> [!TIP]
> **If you don't know an advanced question (e.g., Kubernetes internals):** Say honestly *"I haven't operated Kubernetes in production yet, but from Docker Compose I understand the problems it solves like multi-node scheduling, rolling health-checked deployments, and service discovery."* Honesty + clear mental models beats bluffing every time.

## Interview Deep-Dive

### Q: What is the difference between a Docker Image and a Docker Container?
"A Docker **Image** is an immutable, read-only blueprint built from layered filesystem snapshots (defined by a `Dockerfile`). A **Container** is a live, isolated running process created from that image with a thin writable layer on top. Because containers are ephemeral, our `task-tracker` containers hold zero user state—all persistent state lives in PostgreSQL, MinIO/R2, or named Docker volumes."

### Q: Why did you need both `S3_ENDPOINT` and `S3_PUBLIC_ENDPOINT` in Docker Compose?
"Inside Docker's bridge network, the backend container reaches MinIO via service DNS (`http://minio:9000`). However, a Presigned URL is executed by the **user's browser**, which cannot resolve `minio`. Because AWS Signature V4 cryptographically signs the `Host` header, you cannot just string-replace the hostname—so we instantiate a dedicated `s3Signer` client using `S3_PUBLIC_ENDPOINT` (`http://localhost:9000` locally, identical to `S3_ENDPOINT` on Cloudflare R2)."

### Q: Explain how CORS works and why `CORS_ORIGIN=*` fails with `HttpOnly` cookies.
"CORS is a browser security policy controlling which frontend origins can read responses from a different backend origin. When `fetch()` sends `credentials: 'include'` to attach `HttpOnly` cookies, the Fetch specification forbids `Access-Control-Allow-Origin: *` to prevent arbitrary malicious websites from reading authenticated responses. The backend must echo an exact allowlisted origin (`https://tasks.katapat.dev`) along with `Access-Control-Allow-Credentials: true`."

### Q: How do you guarantee your backend stays up if Redis crashes or hits Upstash free-tier limits?
"We treat Redis strictly as an optional read accelerator using the Cache-Aside pattern. Our `ioredis` client uses short connect timeouts (`2s`) and `maxRetriesPerRequest: 1`, and every `cacheGet`, `cacheSet`, and `invalidateUserTaskCache` call is wrapped in `try/catch`. If Redis fails, `GET /api/tasks` falls through directly to PostgreSQL and `/api/health` reports `200 OK` with `redis: 'degraded'` instead of crashing."

### Q: What happens step-by-step when you merge a Pull Request into `main`?
"First, GitHub Actions runs parallel jobs on Ubuntu runners: `npm ci`, `prisma generate`, `tsc --noEmit`, Vitest unit/integration tests, and a `docker build` check for both multi-stage Dockerfiles. Once merged to `main`, Vercel builds the React/Vite static bundle and deploys it to edge at `tasks.katapat.dev`, while Render builds the backend Docker image, executes `prisma migrate deploy`, verifies `GET /api/health` returns `200 OK`, and shifts live traffic onto `api.tasks.katapat.dev`."

### Q: Why did you choose a Reverse Proxy (Nginx) locally, and what changes in production?
"Locally in Docker Compose, Nginx on port `80` unifies `/` (frontend) and `/api/` (backend) under a single origin (`http://localhost`), handles gzip and proxy headers (`X-Forwarded-For`), and keeps internal services unexposed. In production on Vercel + Render, each platform provides its own managed edge reverse proxy and automatic TLS—so we drop our local `nginx.conf` and instead coordinate `tasks.katapat.dev` and `api.tasks.katapat.dev` via explicit CORS and `Domain=.katapat.dev` Same-Site cookies."
