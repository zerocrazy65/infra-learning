---
id: "04-02"
module: "04-containers-and-nginx"
moduleTitle: "Containers & Reverse Proxy"
order: 13
title: "Nginx Reverse Proxy & Local vs Cloud Edge Routing"
subtitle: "Route / and /api cleanly on port 80, forward proxy headers, and compare with Vercel + Render"
estimatedMinutes: 30
difficulty: "intermediate"
tools: ["Nginx", "Reverse Proxy", "HTTP Headers", "CORS"]
diagram: "nginx-proxy"
checklist:
  - "Write apps/task-tracker/nginx/nginx.conf routing / to frontend:8080 and /api/ to backend:4000"
  - "Forward Host, X-Real-IP, X-Forwarded-For, and X-Forwarded-Proto headers accurately"
  - "Verify nginx.conf syntax cleanly with nginx -t"
  - "Articulate clearly how local Nginx Reverse Proxy differs from Production Vercel + Render"
---

## Why This Matters

A **Reverse Proxy** sits in front of your internal services, acting as the single public doorway. In our local Docker Compose stack, Nginx exposes only port `80` (`http://localhost`) and routes:
- `GET /...` → internal `frontend:8080`
- `/api/...` → internal `backend:4000`

Because the browser sees **one origin** (`http://localhost`), there are zero CORS preflight requests locally, `HttpOnly` cookies stay strictly Same-Origin, and PostgreSQL/Redis/Express ports do not even need to be exposed to the outside network!

## Tools & Core Concepts

- **Forward Proxy vs Reverse Proxy:** A forward proxy hides *clients* from the internet (e.g., corporate VPN); a reverse proxy hides *backend servers* from clients (routing, TLS termination, compression, rate limiting, load balancing).
- **Critical Proxy Headers:**
  - `Host $host`: Preserves the original domain requested by the browser.
  - `X-Real-IP $remote_addr` & `X-Forwarded-For $proxy_add_x_forwarded_for`: Passes the client's actual IP so Express `trust proxy` and `express-rate-limit` identify real users.
  - `X-Forwarded-Proto $scheme`: Tells Express whether the original client connection used `http` or `https`.
- **Local Nginx vs Production Cloud Edge:**
  - **Local:** You manage `nginx.conf` directly as the single gateway (`http://localhost`).
  - **Production:** Vercel Edge serves `tasks.katapat.dev` and Render's managed reverse proxy terminates HTTPS and forwards traffic to your Express container at `api.tasks.katapat.dev`. You do **not** deploy `nginx/nginx.conf` to Vercel or Render; instead, you configure explicit CORS (`credentials: true`) and `Domain=.katapat.dev` cookies!

## Step-by-Step Build Guide

### 1. Write `apps/task-tracker/nginx/nginx.conf`

```nginx
worker_processes auto;

events {
  worker_connections 1024;
}

http {
  include       /etc/nginx/mime.types;
  default_type  application/octet-stream;

  sendfile on;
  keepalive_timeout 65;

  # Basic gzip compression for JSON & JS assets
  gzip on;
  gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;

  upstream frontend_upstream {
    server frontend:8080;
  }

  upstream backend_upstream {
    server backend:4000;
  }

  server {
    listen 80;
    server_name localhost;

    # Security headers at the edge
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    # Route /api/* to Express backend (no trailing slash -> preserves /api prefix!)
    location /api/ {
      proxy_pass http://backend_upstream;
      proxy_http_version 1.1;

      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
      proxy_set_header X-Forwarded-Proto $scheme;

      proxy_read_timeout 60s;
    }

    # Route all other paths to React SPA container
    location / {
      proxy_pass http://frontend_upstream;
      proxy_http_version 1.1;

      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
      proxy_set_header X-Forwarded-Proto $scheme;
    }
  }
}
```

### 2. Understand the Trailing Slash Trap in `proxy_pass`

Compare these two lines carefully:
- `location /api/ { proxy_pass http://backend_upstream; }` (no URI path after upstream) → forwards `/api/tasks` as **`/api/tasks`** (what our Express app expects!).
- `location /api/ { proxy_pass http://backend_upstream/; }` (trailing `/`) → **strips `/api/`** and forwards `/tasks` (causes 404 unless Express drops the `/api` prefix!).

## Verification Checkpoint

Test the syntax of `nginx.conf` (once Docker Compose runs in Chapter `04-03`, or verify directives now):

```bash
docker compose -f apps/task-tracker/docker-compose.yml exec nginx nginx -t
```

Expected: `nginx: the configuration file /etc/nginx/nginx.conf syntax is ok` and `test is successful`.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **`502 Bad Gateway` from Nginx:** Means Nginx is healthy, but the upstream container (`backend:4000`) is either still booting, crashed, or listening on `127.0.0.1` instead of `0.0.0.0`. Express `app.listen(env.PORT)` binds `0.0.0.0` by default in Node.js; check `docker compose logs backend`.

> [!WARNING]
> **Confusing Nginx in `frontend/Dockerfile` vs root `nginx/nginx.conf`:** The tiny Nginx inside `frontend` only serves static built HTML/JS files with SPA fallback (`try_files`). The root `nginx` container is the **Reverse Proxy Gateway** uniting `/` and `/api/` on port 80.

## Interview Deep-Dive

### Q: What is a Reverse Proxy and why did you put Nginx in front of Frontend and Backend in Docker Compose?
"A reverse proxy acts as the single public entry point for backend services. In our Docker Compose stack, Nginx listens on port `80`, routes `/` to the frontend container and `/api/` to Express, enables gzip compression, forwards client IP headers (`X-Forwarded-For`), and keeps both frontend and API on the same origin (`http://localhost`), avoiding CORS complexity locally."

### Q: Why isn't `nginx/nginx.conf` deployed to Vercel or Render in production?
"In our free-tier cloud architecture, Vercel's global CDN and Render's managed ingress layer already act as managed reverse proxies handling TLS certificates, HTTP/2, and edge routing. So local Compose uses Nginx to model a self-hosted reverse-proxy setup, while production uses managed cloud edges plus explicit CORS and `.katapat.dev` Same-Site cookies."
