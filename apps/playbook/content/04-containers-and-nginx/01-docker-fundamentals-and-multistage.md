---
id: "04-01"
module: "04-containers-and-nginx"
moduleTitle: "Containers & Reverse Proxy"
order: 12
title: "Docker Fundamentals & Multi-Stage Non-Root Builds"
subtitle: "Shrink images, leverage layer caching, and harden backend & frontend Dockerfiles"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["Docker", "Multi-stage Build", "Alpine Linux", "Nginx"]
diagram: "multi-stage-docker"
checklist:
  - "Write .dockerignore files for both backend and frontend"
  - "Write multi-stage non-root backend/Dockerfile with Prisma client generation and HEALTHCHECK"
  - "Write multi-stage frontend/Dockerfile compiling Vite into a minimal nginx:alpine runtime"
  - "Build both images locally and verify non-root UID and slim image size"
---

## Why This Matters

A naive Dockerfile that copies everything into `node:22` produces an image over **1 GB**, ships TypeScript compilers and `devDependencies` into production, invalidates Docker cache on every single line edit, and runs as **`root`** (UID 0). Writing **multi-stage, layer-cached, non-root Dockerfiles** is the #1 practical Docker skill tested in DevOps and Full-Stack interviews.

## Tools & Core Concepts

- **Layer Caching:** Docker caches each `RUN`/`COPY` instruction top-to-bottom. Copying `package*.json` and running `npm ci` **before** `COPY src/ ./src/` means editing a TypeScript file never re-downloads 300 npm packages!
- **Multi-Stage Build:** Stage 1 (`builder`) installs `devDependencies`, runs `prisma generate` and `tsc` (or `vite build`). Stage 2 (`runner`) starts fresh from a tiny base image and copies **only** `dist/` + production `node_modules` (or static HTML/JS into `nginx:alpine`).
- **Non-Root User (`USER node`):** Limits blast radius if an attacker ever achieves remote code execution inside the container.
- **`.dockerignore`:** Prevents host `node_modules`, `.env`, and `.git` from leaking into the Docker build context.

## Step-by-Step Build Guide

### 1. Create `.dockerignore` in Both `backend/` and `frontend/`

```text
# apps/task-tracker/backend/.dockerignore (and frontend/.dockerignore)
node_modules
dist
.env
.env.*
coverage
*.log
.DS_Store
```

### 2. Backend Multi-Stage Dockerfile (`apps/task-tracker/backend/Dockerfile`)

```dockerfile
# Stage 1: Build TypeScript & generate Prisma Client
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma/
RUN npm ci

COPY tsconfig.json ./
COPY src ./src/
RUN npx prisma generate && npm run build

# Stage 2: Production runtime (minimal & non-root)
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# OpenSSL is required by Prisma query engine on Alpine
RUN apk add --no-cache openssl

COPY package.json package-lock.json ./
COPY prisma ./prisma/
RUN npm ci --omit=dev && npx prisma generate

COPY --from=builder /app/dist ./dist
RUN chown -R node:node /app

USER node
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/health || exit 1

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
```

> [!TIP]
> Running `npx prisma migrate deploy && node dist/server.js` ensures every new container boot on Docker Compose or Render automatically applies pending SQL migrations before accepting traffic.

### 3. Frontend Multi-Stage Dockerfile (`apps/task-tracker/frontend/Dockerfile`)

```dockerfile
# Stage 1: Compile React + Vite static bundle
FROM node:22-alpine AS builder
WORKDIR /app

ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve static SPA files with Nginx
FROM nginx:1.27-alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html

# SPA fallback so refreshing /login or /tasks returns index.html
RUN printf 'server {\n\
  listen 8080;\n\
  root /usr/share/nginx/html;\n\
  index index.html;\n\
  location / {\n\
    try_files $uri $uri/ /index.html;\n\
  }\n\
}\n' > /etc/nginx/conf.d/default.conf

RUN chown -R nginx:nginx /var/cache/nginx /var/log/nginx /etc/nginx/conf.d && \
    touch /var/run/nginx.pid && chown nginx:nginx /var/run/nginx.pid

USER nginx
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
```

Notice we listen on non-privileged port `8080` so Nginx can run safely as non-root `USER nginx`!

## Verification Checkpoint

Build both images and inspect their size and runtime user:

```bash
docker build -t task-tracker-backend ./apps/task-tracker/backend
docker build -t task-tracker-frontend --build-arg VITE_API_URL="" ./apps/task-tracker/frontend
docker images | grep task-tracker
docker run --rm --entrypoint id task-tracker-backend
```

Expected:
- Frontend image is ~45–55 MB (just Alpine + Nginx + static bundle — zero Node.js!).
- Backend `id` prints `uid=1000(node) gid=1000(node)` (non-root verified!).

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Prisma fails on Alpine with `libssl.so` not found:** `node:22-alpine` omits OpenSSL by default. Always include `RUN apk add --no-cache openssl` in the runner stage when using Prisma on Alpine.

> [!WARNING]
> **Missing `prisma` CLI in production runner:** Because `prisma` is installed in `devDependencies`, `npm ci --omit=dev` omits the `prisma` CLI! Either move `prisma` into `dependencies` (recommended for Render auto-migration on boot) OR copy `node_modules/prisma` cleanly so `npx prisma migrate deploy` works offline without downloading from npm at container boot.

## Interview Deep-Dive

### Q: Why use a multi-stage Dockerfile instead of a single-stage Dockerfile?
"Multi-stage builds separate build-time dependencies (TypeScript compiler, Vite bundler, testing libs) from the runtime image. For our frontend, the builder uses Node 22 to compile React, and the final stage is pure `nginx:alpine` with zero Node binary—shrinking the image from ~900 MB to ~50 MB, speeding up Render/CI deploys, and dramatically reducing the security attack surface."

### Q: Why is the order of `COPY package.json` → `RUN npm ci` → `COPY src/` so important?
"Docker builds images in immutable cached layers. If you run `COPY . .` before `npm ci`, changing a single character in a React component invalidates the `npm ci` layer and forces a full re-install on every build. Copying lockfiles first lets Docker reuse the cached dependency layer whenever dependencies haven't changed."
