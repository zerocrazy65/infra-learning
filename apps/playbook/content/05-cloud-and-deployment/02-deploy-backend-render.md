---
id: "05-02"
module: "05-cloud-and-deployment"
moduleTitle: "Cloud & Deployment"
order: 16
title: "Deploying the Backend Docker Container to Render"
subtitle: "Configure Render Docker Web Service, prisma migrate deploy, api.tasks.katapat.dev, and health checks"
estimatedMinutes: 30
difficulty: "intermediate"
tools: ["Render", "Docker", "DNS CNAME", "Prisma Migrate", "HTTPS"]
checklist:
  - "Create a Render Web Service (Docker) pointing to Root Directory apps/task-tracker/backend"
  - "Configure all production environment variables including COOKIE_DOMAIN=.katapat.dev and CORS_ORIGIN=https://tasks.katapat.dev"
  - "Set Render Health Check Path to /api/health and verify automatic prisma migrate deploy on boot"
  - "Attach custom domain api.tasks.katapat.dev via DNS CNAME and verify HTTPS certificate"
---

## Why This Matters

Deploying a real Docker container to Render connects everything you built in Modules 01–04: Render pulls your GitHub repo, builds your exact multi-stage `Dockerfile`, injects your production secrets, runs `prisma migrate deploy` before serving traffic, polls `/api/health` for zero-downtime swap, and provisions an automatic TLS certificate for `api.tasks.katapat.dev`.

## Tools & Core Concepts

- **Monorepo Root Directory (`apps/task-tracker/backend`):** Tells Render to scope Docker builds cleanly to the backend subfolder without rebuilding when you edit `apps/playbook`.
- **Render Health Check Path (`/api/health`):** Render waits until `/api/health` returns HTTP `200` before routing live traffic to the new container—preventing broken deployments from taking down production.
- **Custom Subdomain (`api.tasks.katapat.dev`):** Sharing the parent root domain `katapat.dev` with Vercel (`tasks.katapat.dev`) enables `COOKIE_DOMAIN=.katapat.dev` with `SameSite=Lax; Secure; HttpOnly` across every browser.
- **Free-Tier Constraints:** 512 MB RAM, 0.1 CPU, spins down after 15 minutes idle (30–50s cold start).

## Step-by-Step Build Guide

### 1. Create the Render Web Service

1. Open [Render Dashboard](https://dashboard.render.com) → **New + → Web Service**.
2. Connect your GitHub repo (`infra-learning`).
3. Configure service settings:
   - **Name:** `task-tracker-api`
   - **Region:** Singapore *(matching Neon & Upstash)*
   - **Branch:** `main`
   - **Root Directory:** `apps/task-tracker/backend`
   - **Runtime:** `Docker`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/api/health`

### 2. Configure Production Environment Variables

Add these variables under Render → **Environment**:

```bash
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://...pooler.neon.tech/neondb?sslmode=require
DIRECT_URL=postgresql://...neon.tech/neondb?sslmode=require
JWT_SECRET=<output of openssl rand -hex 32>
JWT_EXPIRES_IN=7d
COOKIE_NAME=task_tracker_token
COOKIE_DOMAIN=.katapat.dev
CORS_ORIGIN=https://tasks.katapat.dev
REDIS_URL=rediss://default:<password>@<host>.upstash.io:6379
S3_REGION=auto
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_PUBLIC_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_BUCKET=task-attachments
S3_ACCESS_KEY_ID=<r2-access-key>
S3_SECRET_ACCESS_KEY=<r2-secret-key>
S3_FORCE_PATH_STYLE=false
```

### 3. Attach Custom Domain (`api.tasks.katapat.dev`)

1. In Render → **Settings → Custom Domains** → click **Add Custom Domain** → enter `api.tasks.katapat.dev`.
2. Render displays a target hostname (e.g., `task-tracker-api.onrender.com`).
3. Open your DNS manager for `katapat.dev` (e.g., Cloudflare DNS) and add a **CNAME** record:
   - **Type:** `CNAME`
   - **Name:** `api.tasks`
   - **Target:** `<your-service>.onrender.com`
   - **Proxy status (if Cloudflare DNS):** Set to **DNS only (gray cloud)** first while Render issues the Let's Encrypt TLS certificate!
4. Click **Verify** in Render and wait 1–3 minutes for TLS issuance.

## Verification Checkpoint

Test the live HTTPS endpoint directly from your terminal:

```bash
curl -i https://api.tasks.katapat.dev/api/health
```

Expected: `HTTP/2 200`, valid TLS certificate, and JSON `{"status":"ok","db":"ok","redis":"ok",...}`.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **`prisma` CLI not found on Render boot:** Double-check `backend/package.json` includes `prisma` under `"dependencies"` (not only `devDependencies`) so `npm ci --omit=dev` retains the CLI needed for `npx prisma migrate deploy` inside `CMD`.

> [!WARNING]
> **Render binds `$PORT` dynamically if set:** Render defaults to `10000` unless you explicitly set `PORT=4000` in Environment Variables (which matches `EXPOSE 4000` and `HEALTHCHECK` in our Dockerfile).

## Interview Deep-Dive

### Q: How does Render perform zero-downtime deployments using `/api/health`?
"When a new commit triggers a Docker build, Render keeps the old container serving live traffic while starting the new container, running `prisma migrate deploy`, and polling `GET /api/health`. Only after `/api/health` returns `200 OK` (confirming Express and PostgreSQL connectivity) does Render atomically switch its load balancer to the new container and send `SIGTERM` to drain the old one."

### Q: Why keep migrations backward-compatible during zero-downtime deployments?
"During the brief overlap when the new container runs `prisma migrate deploy` while the old container is still serving live traffic, dropping or renaming a column immediately would break the old container. Safe migrations follow an expand-and-contract pattern (add nullable column → deploy code → backfill → remove old column later)."
