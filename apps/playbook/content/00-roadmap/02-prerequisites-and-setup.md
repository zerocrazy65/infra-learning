---
id: "00-02"
module: "00-roadmap"
moduleTitle: "Roadmap & Architecture"
order: 2
title: "Prerequisites, Local Toolchain & Free-Tier Accounts"
subtitle: "Verify Node, Docker, Git, and register every free-tier cloud service cleanly"
estimatedMinutes: 20
difficulty: "beginner"
tools: ["Node.js", "Docker Desktop", "Git", "Neon", "Upstash", "Cloudflare R2", "Vercel", "Render"]
checklist:
  - "Verify Node.js >= 20, npm >= 10, Git, and Docker Compose v2 in your terminal"
  - "Confirm Docker daemon runs cleanly with a hello-world container test"
  - "Create free-tier accounts on GitHub, Neon, Upstash, Vercel, and Render"
  - "Decide between Cloudflare R2 (card required, 0 egress) or Supabase Storage S3 (no card)"
---

## Why This Matters

Environment mismatches ("works on my machine, fails on CI/Render") are the number one time sink for junior developers. Verifying exact tool versions upfront—especially **Node.js LTS** and **Docker Compose v2** (`docker compose` with a space, not legacy `docker-compose`)—eliminates hours of phantom build errors later.

## Tools & Core Concepts

- **Node.js 20+ / 22+ LTS:** Matches modern ES2022 support, built-in `fetch`, and our Docker base image (`node:22-alpine`).
- **Docker Desktop (macOS/Windows) or Docker Engine (Linux):** Runs Linux containers locally and includes `docker compose` v2.
- **Git + SSH Key:** Enables pushing both application code and `.github/workflows/ci.yml` without OAuth `workflow` scope issues.
- **DNS Provider for `katapat.dev`:** Needed in Module 05 to add CNAME records for `tasks.katapat.dev` (Vercel) and `api.tasks.katapat.dev` (Render).

## Step-by-Step Build Guide

### 1. Verify Local CLI Versions

Run these checks in your terminal:

```bash
node -v          # Expected: v20.x or v22.x+
npm -v           # Expected: 10.x+
git --version    # Expected: git version 2.x+
docker --version # Expected: Docker version 24.x+
docker compose version # Expected: Docker Compose version v2.x+
```

### 2. Verify Docker Daemon Can Pull and Run Images

```bash
docker run --rm hello-world
```

If Docker Desktop is paused, open Docker Desktop first and wait until the status indicator turns green.

### 3. Recommended VS Code Extensions

Install these extensions to catch config issues before runtime:

- **Prisma** (`Prisma.prisma`) — syntax highlighting and auto-formatting for `schema.prisma`
- **Docker** (`ms-azuretools.vscode-docker`) — Dockerfile linting and container explorer
- **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`) — class autocomplete
- **REST Client** or **Thunder Client** — quick HTTP testing alongside `curl`

### 4. Free-Tier Cloud Account Checklist

Sign in with your GitHub account wherever possible to keep deployments one-click:

| Service | Free Tier Allowance | Card Required? | Purpose |
|---|---|---|---|
| **GitHub** | Unlimited public repos, 2,000 CI min/mo | No | Source control + GitHub Actions |
| **Neon** | 0.5 GB storage, autosuspend compute | No | Managed PostgreSQL (`DATABASE_URL` + `DIRECT_URL`) |
| **Upstash** | 10,000 commands/day, 256 MB | No | Managed TLS Redis (`REDIS_URL`) |
| **Cloudflare R2** | 10 GB storage, 0 egress fees | **Yes** | Primary S3-compatible object storage |
| **Supabase Storage** *(Fallback)* | 1 GB storage, S3 protocol endpoint | **No** | Zero-card S3-compatible alternative to R2 |
| **Render** | 750 free web service hours/mo, 512 MB RAM | No | Dockerized Express backend |
| **Vercel** | 100 GB bandwidth/mo, custom domains + TLS | No | Static React/Vite frontend |

> [!TIP]
> You do **not** need to provision cloud databases or buckets yet. Just knowing your account options is enough—Modules 01 through 04 run 100% locally first.

## Verification Checkpoint

Run one combined sanity check:

```bash
node -v && npm -v && docker compose version && ssh -T git@github.com
```

Expected: All three versions print cleanly and GitHub SSH responds with `You've successfully authenticated`.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **`Cannot connect to the Docker daemon`** — On macOS, Docker Desktop must be running in the menu bar before running `docker` commands. Check with `docker info`.

> [!WARNING]
> **Apple Silicon (M1/M2/M3/M4) architecture mismatch:** Local Mac builds produce `linux/arm64` images by default, while Render builds on `linux/amd64`. Because Render builds directly from your `Dockerfile` in GitHub (rather than pushing your local binary image), your multi-stage `Dockerfile` will compile cleanly for `amd64` automatically. Avoid hardcoding `--platform=linux/arm64` in Dockerfiles.

## Interview Deep-Dive

### Q: Why does container architecture (`arm64` vs `amd64`) matter when developing on Apple Silicon Macs?
"Docker containers share the host Linux kernel and execute native CPU instructions. An image built on Apple Silicon (`linux/arm64`) will fail with `exec format error` if pushed directly to an `amd64` cloud server unless built as a multi-arch image via `docker buildx` or compiled directly on the target CI/CD platform like Render."

### Q: Why choose Node.js LTS (`20` or `22`) in Dockerfiles instead of `node:latest`?
"Pinning a major LTS tag like `node:22-alpine` ensures reproducible builds, predictable security patches, and prevents sudden breaking runtime upgrades when a new odd-numbered Node release ships."
