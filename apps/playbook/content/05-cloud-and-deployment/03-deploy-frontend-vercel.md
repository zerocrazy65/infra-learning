---
id: "05-03"
module: "05-cloud-and-deployment"
moduleTitle: "Cloud & Deployment"
order: 17
title: "Deploying the Frontend SPA to Vercel & Custom Domain"
subtitle: "Configure monorepo Root Directory, SPA rewrites, tasks.katapat.dev, and Same-Site cookies"
estimatedMinutes: 25
difficulty: "beginner"
tools: ["Vercel", "SPA Routing", "DNS CNAME", "CORS", "HttpOnly Cookie"]
checklist:
  - "Write apps/task-tracker/frontend/vercel.json with SPA fallback rewrite to /index.html"
  - "Import repo into Vercel with Root Directory apps/task-tracker/frontend and VITE_API_URL=https://api.tasks.katapat.dev"
  - "Attach custom domain tasks.katapat.dev via DNS CNAME and verify HTTPS"
  - "Test full login, cookie persistence across refresh, task CRUD, and R2 upload on https://tasks.katapat.dev"
---

## Why This Matters

Deploying a Single-Page Application (React Router) to a static edge CDN like Vercel introduces two classic production traps:
1. **Direct-URL 404s:** Refreshing `https://tasks.katapat.dev/login` asks Vercel's CDN for a literal file `/login`, returning `404 Not Found` unless `vercel.json` rewrites unknown paths to `/index.html`.
2. **Cross-Domain Cookie & CORS Alignment:** Every URL—Vercel's `VITE_API_URL`, Render's `CORS_ORIGIN` + `COOKIE_DOMAIN`, and R2's Bucket CORS `AllowedOrigins`—must match the exact `https://tasks.katapat.dev` origin down to scheme and lack of trailing slash.

## Tools & Core Concepts

- **Vercel Edge CDN:** Builds your Vite bundle (`npm run build` → `dist/`) and distributes immutable hashed JS/CSS assets globally with automatic HTTPS.
- **`vercel.json` SPA Rewrite:** Routes client-side paths (`/login`, `/register`) back to `index.html` so React Router handles them.
- **Same-Site Subdomain Cookie Alignment:**
  - Frontend: `https://tasks.katapat.dev`
  - Backend: `https://api.tasks.katapat.dev`
  - Cookie: `Domain=.katapat.dev; Path=/; HttpOnly; Secure; SameSite=Lax`
  - Browser treats `tasks.katapat.dev` → `api.tasks.katapat.dev` as **Same-Site**!
- **Fallback Option (Before Custom Domain DNS Is Ready):** If you ever test on Vercel's default `*.vercel.app` URL before connecting `tasks.katapat.dev`, you can proxy `/api/*` directly through `vercel.json` rewrites (`{ "source": "/api/(.*)", "destination": "https://<your-render>.onrender.com/api/$1" }`) with `VITE_API_URL=""` and empty `COOKIE_DOMAIN` so cookies remain strictly Same-Origin!

## Step-by-Step Build Guide

### 1. Create `apps/task-tracker/frontend/vercel.json`

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

*(Note: If you ever use the optional `/api/*` Vercel proxy fallback without a custom domain, put the `/api/(.*)` rewrite rule **above** `/(.*)` so API calls match first!)*

### 2. Import Project on Vercel

1. Go to [Vercel Dashboard](https://vercel.com/new) → **Import Git Repository** → select `infra-learning`.
2. Configure Build Settings:
   - **Project Name:** `task-tracker`
   - **Framework Preset:** `Vite`
   - **Root Directory:** `apps/task-tracker/frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable (Production):
   - `VITE_API_URL` = `https://api.tasks.katapat.dev`
4. Click **Deploy**.

### 3. Attach Custom Domain (`tasks.katapat.dev`)

1. In Vercel Project → **Settings → Domains** → add `tasks.katapat.dev`.
2. Add the requested **CNAME** record in your DNS provider for `katapat.dev`:
   - **Type:** `CNAME`
   - **Name:** `tasks`
   - **Target:** `cname.vercel-dns.com`
3. Wait ~1 minute for Vercel to verify DNS and issue HTTPS.

### 4. Bonus: Deploy Your Playbook Too (`playbook.katapat.dev`)

Because `apps/playbook/vercel.json` is already pre-configured, you can optionally import the same repo a second time on Vercel with Root Directory `apps/playbook` and domain `playbook.katapat.dev` to read this Playbook on your phone anywhere!

## Verification Checkpoint

Open `https://tasks.katapat.dev` in a clean private/incognito browser window (including Safari or mobile):
1. Register a user and refresh on `/` and `/login` → zero 404s, session persists via `HttpOnly` cookie.
2. Create a task, attach an image and a PDF → verify direct `PUT` to Cloudflare R2 returns `200 OK` in DevTools Network tab.
3. Reload the page and click an attachment → verify Presigned `GET` opens the private file cleanly.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Trailing slash in `CORS_ORIGIN` or `VITE_API_URL`:** `https://tasks.katapat.dev/` (with trailing slash) does **not** match the browser `Origin: https://tasks.katapat.dev` header and causes CORS rejection. Never put a trailing slash in `CORS_ORIGIN`.

> [!WARNING]
> **Preview deployments (`*.vercel.app`) won't share `.katapat.dev` cookies:** That is expected security behavior! Test full cookie auth on `https://tasks.katapat.dev` (or add the `/api/*` rewrite fallback for preview branches).

## Interview Deep-Dive

### Q: Why does refreshing `/login` on a React SPA return 404 on static hosts unless you configure a rewrite rule?
"React Router performs client-side routing via the browser History API. When you navigate internally, React intercepts the click. When you press Refresh on `/login`, the browser sends a real `GET /login` request to Vercel's CDN. Without a fallback rewrite (`/(.*) -> /index.html`), the CDN looks for a physical `/login` file, doesn't find one, and returns 404."

### Q: How did you avoid third-party cookie blocking between your Vercel frontend and Render backend?
"Browsers treat `*.vercel.app` and `*.onrender.com` as separate eTLD+1 sites and block cross-site cookies under Safari ITP and Chrome privacy settings. By mapping our custom domain subdomains `tasks.katapat.dev` (Vercel) and `api.tasks.katapat.dev` (Render) under the same root domain `katapat.dev`, browsers classify API requests as **Same-Site**, allowing `HttpOnly; Secure; SameSite=Lax; Domain=.katapat.dev` cookies reliably everywhere."
