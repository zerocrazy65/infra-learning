---
id: "05-01"
module: "05-cloud-and-deployment"
moduleTitle: "Cloud & Deployment"
order: 15
title: "Provisioning Cloud Data Services (Neon, Upstash, R2)"
subtitle: "Swap local Postgres, Redis, and MinIO to managed free-tier cloud strictly via .env"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["Neon", "Upstash", "Cloudflare R2", "Supabase Storage", "TLS"]
checklist:
  - "Create Neon PostgreSQL project and copy both Pooled (DATABASE_URL) and Direct (DIRECT_URL) strings"
  - "Create Upstash Redis database and copy the TLS rediss:// connection URL"
  - "Create private Cloudflare R2 bucket, scoped API token, and browser CORS policy (or Supabase Storage S3 fallback)"
  - "Verify local backend connects cleanly to all three cloud services using only .env changes"
---

## Why This Matters

This is the payoff of our entire Local Parity design: you are about to replace **three local Docker infrastructure services** (PostgreSQL, Redis, MinIO) with **three managed cloud services** (Neon, Upstash, Cloudflare R2) by changing **zero lines of application code**—only environment variables!

## Tools & Core Concepts

- **Neon PostgreSQL (Pooled vs Direct):**
  - **Pooled URL** (hostname includes `-pooler`): goes into `DATABASE_URL` for runtime Express queries.
  - **Direct URL** (no `-pooler`): goes into `DIRECT_URL` so `prisma migrate deploy` runs DDL safely.
- **Upstash Redis (`rediss://`):** Notice the double `s` in `rediss://`—enforces TLS encryption in transit between Render and Upstash!
- **Cloudflare R2 (Private Bucket + CORS):**
  - Because browsers upload directly to R2 via Presigned `PUT` URLs, you **must** configure a **Bucket CORS Policy** allowing `PUT` and `GET` from `https://tasks.katapat.dev` (and `http://localhost:5173` while testing).
  - **Zero-Credit-Card Fallback (Supabase Storage S3):** If you prefer not to add a credit card to Cloudflare, create a free Supabase project → Storage → create a private bucket `task-attachments` → Settings → Storage → generate S3 Access Key & Secret Key → set `S3_ENDPOINT=https://<project-ref>.supabase.co/storage/v1/s3`, `S3_REGION=<region>`, `S3_FORCE_PATH_STYLE=true`. Zero code changes!

## Step-by-Step Build Guide

### 1. Provision Neon PostgreSQL

1. Go to [Neon Console](https://console.neon.tech) → **New Project** (name: `task-tracker`, region close to your Render region, e.g., Singapore `ap-southeast-1`).
2. Copy the **Pooled connection string** (`?sslmode=require`) → save as `DATABASE_URL`.
3. Toggle off "Connection pooling" and copy the **Direct connection string** → save as `DIRECT_URL`.

### 2. Provision Upstash Redis

1. Go to [Upstash Console](https://console.upstash.com) → **Create Database** (region closest to Render, TLS enabled).
2. Under **Connect → Node (ioredis)**, copy the full `rediss://default:<password>@<endpoint>.upstash.io:6379` URI → save as `REDIS_URL`.

### 3. Provision Cloudflare R2 (Primary)

1. Go to **Cloudflare Dashboard → R2 Object Storage → Create bucket** named `task-attachments` (keep **Public Access: Disabled**).
2. Go to **R2 → Manage R2 API Tokens → Create API Token**:
   - Permission: **Object Read & Write**
   - Specify bucket: **`task-attachments` only** *(Principle of Least Privilege!)*
   - Copy **Access Key ID**, **Secret Access Key**, and **S3 API Endpoint** (`https://<account-id>.r2.cloudflarestorage.com`).
3. Open `task-attachments` → **Settings → CORS Policy** and add:

```json
[
  {
    "AllowedOrigins": [
      "https://tasks.katapat.dev",
      "http://localhost:5173"
    ],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

### 4. Smoke-Test Cloud Cutover From Local Backend

Temporarily put your Neon, Upstash, and R2 values into `apps/task-tracker/backend/.env` (keeping `S3_FORCE_PATH_STYLE=false` and `S3_PUBLIC_ENDPOINT` equal to `S3_ENDPOINT` for R2):

```bash
cd apps/task-tracker/backend
npx prisma migrate deploy
npm run dev
```

Hit `curl http://localhost:4000/api/health` and test uploading a file from `http://localhost:5173`.

## Verification Checkpoint

Confirm all three cloud services respond cleanly:
1. `GET /api/health` returns `{"status":"ok","db":"ok","redis":"ok"}`.
2. Neon Console → Tables shows `User`, `Task`, `Attachment`.
3. Upstash Console → Data Browser shows a `tasks:<userId>:<hash>` key after calling `GET /api/tasks`.
4. Cloudflare R2 bucket shows your uploaded file under `users/...`.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **R2 Presigned PUT blocked by CORS (`No 'Access-Control-Allow-Origin'`):** Express CORS does NOT control direct browser uploads to R2! You must add your exact frontend origin (`https://tasks.katapat.dev`) inside the **R2 Bucket CORS Policy** with `AllowedMethods: ["PUT", "GET", "HEAD"]` and `AllowedHeaders: ["Content-Type"]`.

> [!WARNING]
> **Region mismatch latency:** Putting Render in Oregon (US-West) while Neon and Upstash are in Singapore adds ~180 ms **per query** across the Pacific! Pick the same geographic region (e.g., Singapore) for Render, Neon, and Upstash whenever available.

## Interview Deep-Dive

### Q: Why did you scope your R2 API token to a single bucket with Object Read & Write instead of Account Admin?
"That follows the **Principle of Least Privilege**. If the backend environment variables were ever leaked, an attacker could not list or delete other buckets or alter Cloudflare DNS settings—blast radius is strictly limited to `task-attachments`."

### Q: Why did you pick the same cloud region for Render, Neon, and Upstash?
"A single API endpoint often performs 2–4 round trips to Redis and PostgreSQL. Co-locating compute, database, and cache in the same region (e.g., Singapore) keeps inter-service network latency in the low single-digit milliseconds instead of hundreds of milliseconds over cross-continent links."
