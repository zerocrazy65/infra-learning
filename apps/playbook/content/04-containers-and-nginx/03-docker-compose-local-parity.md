---
id: "04-03"
module: "04-containers-and-nginx"
moduleTitle: "Containers & Reverse Proxy"
order: 14
title: "6-Service Docker Compose & Local Production Parity"
subtitle: "Orchestrate nginx, frontend, backend, postgres, redis, and minio with health checks"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["Docker Compose", "Docker Networking", "Named Volumes", "MinIO", "Healthcheck"]
diagram: "compose-network"
checklist:
  - "Write apps/task-tracker/docker-compose.yml with all 6 services plus minio-init bucket bootstrap"
  - "Use depends_on with condition: service_healthy so backend waits for postgres and redis"
  - "Boot the entire stack via docker compose up --build and test http://localhost end-to-end"
  - "Practice debugging with docker compose ps, logs, exec, and clean teardown (down vs down -v)"
---

## Why This Matters

Starting Postgres, Redis, MinIO, Express, Vite, and Nginx manually in six terminals is fragile and impossible to hand to a teammate. With a single `docker compose up --build`, Docker creates a private bridge network where containers discover each other by **service name DNS** (`postgres`, `redis`, `minio`, `backend`, `frontend`), persists database and bucket data in **named volumes**, and starts services in exact dependency order using **`HEALTHCHECK`**.

## Tools & Core Concepts

- **Container DNS (Bridge Network):** Inside Docker Compose, `localhost` inside the `backend` container means *the backend container itself*, NOT your laptop and NOT Postgres! Containers talk to each other using service names: `postgresql://...@postgres:5432/task_tracker`, `redis://redis:6379`, `http://minio:9000`.
- **Named Volumes (`pg_data`, `minio_data`):** Persist database tables and uploaded files across `docker compose down` and container rebuilds. Only `docker compose down -v` wipes volumes.
- **`depends_on` + `condition: service_healthy`:** Without `service_healthy`, `depends_on` only waits for container start—causing Express/Prisma to crash while PostgreSQL is still initializing!
- **One-Shot Init Container (`minio-init`):** Uses `minio/mc` to automatically create the `task-attachments` bucket and configure CORS on `http://localhost` so the whole stack works zero-touch on first boot!

## Step-by-Step Build Guide

### 1. Stop Any Standalone Containers From Earlier Modules

```bash
docker rm -f task-tracker-pg task-tracker-redis task-tracker-minio 2>/dev/null || true
```

### 2. Write `apps/task-tracker/docker-compose.yml`

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-postgres}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-postgres}
      POSTGRES_DB: ${POSTGRES_DB:-task_tracker}
    volumes:
      - pg_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-postgres} -d ${POSTGRES_DB:-task_tracker}"]
      interval: 5s
      timeout: 5s
      retries: 10

  redis:
    image: redis:7-alpine
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${S3_ACCESS_KEY_ID:-minioadmin}
      MINIO_ROOT_PASSWORD: ${S3_SECRET_ACCESS_KEY:-minioadmin123}
    ports:
      - "9000:9000"   # Required so browser can upload directly via Presigned URLs
      - "9001:9001"   # MinIO web console
    volumes:
      - minio_data:/data
    healthcheck:
      test: ["CMD", "mc", "ready", "local"]
      interval: 5s
      timeout: 5s
      retries: 10

  minio-init:
    image: minio/mc:latest
    depends_on:
      minio:
        condition: service_healthy
    entrypoint: >
      /bin/sh -c "
      mc alias set local http://minio:9000 ${S3_ACCESS_KEY_ID:-minioadmin} ${S3_SECRET_ACCESS_KEY:-minioadmin123};
      mc mb --ignore-existing local/${S3_BUCKET:-task-attachments};
      exit 0;
      "

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      NODE_ENV: development
      PORT: 4000
      DATABASE_URL: postgresql://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD:-postgres}@postgres:5432/${POSTGRES_DB:-task_tracker}?schema=public
      DIRECT_URL: postgresql://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD:-postgres}@postgres:5432/${POSTGRES_DB:-task_tracker}?schema=public
      JWT_SECRET: ${JWT_SECRET:-dev-super-secret-jwt-key-at-least-32-chars}
      JWT_EXPIRES_IN: 7d
      COOKIE_NAME: task_tracker_token
      COOKIE_DOMAIN: ""
      CORS_ORIGIN: http://localhost
      REDIS_URL: redis://redis:6379
      S3_REGION: us-east-1
      S3_ENDPOINT: http://minio:9000
      S3_PUBLIC_ENDPOINT: http://localhost:9000
      S3_BUCKET: ${S3_BUCKET:-task-attachments}
      S3_ACCESS_KEY_ID: ${S3_ACCESS_KEY_ID:-minioadmin}
      S3_SECRET_ACCESS_KEY: ${S3_SECRET_ACCESS_KEY:-minioadmin123}
      S3_FORCE_PATH_STYLE: "true"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      minio:
        condition: service_healthy

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        VITE_API_URL: ""
    depends_on:
      - backend

  nginx:
    image: nginx:1.27-alpine
    ports:
      - "80:80"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    depends_on:
      - frontend
      - backend

volumes:
  pg_data:
  minio_data:
```

### 3. Boot & Debug the Complete Stack

```bash
cd apps/task-tracker
docker compose up --build -d
docker compose ps
docker compose logs -f backend
```

Essential container debugging commands you should know by heart:
- `docker compose ps` — see container states and `(healthy)` badges
- `docker compose logs --tail=100 -f backend` — inspect live structured JSON logs
- `docker compose exec backend sh` — open a shell inside the running backend container
- `docker compose exec postgres psql -U postgres -d task_tracker` — inspect tables directly
- `docker compose down` — stop containers while **keeping** volumes (`down -v` deletes data!)

## Verification Checkpoint

1. Open `http://localhost` (no port needed — served by Nginx on port 80!).
2. Register a new account, create a task, attach an image/PDF (uploading directly to `http://localhost:9000`), refresh the page (confirming SPA fallback + `HttpOnly` cookie session), and check `curl http://localhost/api/health` → `{"status":"ok","db":"ok","redis":"ok"}`.
3. Run `docker compose restart backend` and verify your tasks and uploaded files survive completely intact.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Using `localhost` inside `DATABASE_URL` or `REDIS_URL` in `docker-compose.yml`:** Inside the `backend` container, `localhost:5432` points to `backend` itself (`ECONNREFUSED`). Always use Docker service hostnames (`postgres:5432`, `redis:6379`, `minio:9000`).

> [!WARNING]
> **Port 80 already in use on macOS/Linux:** If another local server occupies port 80, change `nginx` ports to `"8080:80"` and update `CORS_ORIGIN: http://localhost:8080`—everything inside the Docker network stays unchanged.

## Interview Deep-Dive

### Q: Why does `depends_on` alone not guarantee that your backend won't crash waiting for PostgreSQL?
"Plain `depends_on` only waits until the Postgres container *process* starts, not until PostgreSQL finishes initializing and accepting TCP connections. Combining `depends_on` with `condition: service_healthy` and a `pg_isready` health check ensures the backend starts only after PostgreSQL is genuinely ready to accept migrations and queries."

### Q: What is the difference between `docker compose down` and `docker compose down -v`?
"`docker compose down` stops and removes containers and the default bridge network while preserving named volumes (`pg_data`, `minio_data`) so your database and uploaded files remain intact. Adding `-v` also destroys those named volumes—useful for a clean reset during testing, dangerous if run unintentionally."
