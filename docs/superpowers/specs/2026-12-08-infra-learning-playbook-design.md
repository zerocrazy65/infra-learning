# Design Spec: Infra-Learning Monorepo & Personal Build Playbook

- **Date:** 2026-12-08
- **Status:** Ready for User Approval
- **Workspace:** `/Users/katapatsup/Documents/Research/infra-learning`

---

## 1. Intent & Why

The user is preparing to apply for a **Junior Full-Stack Developer** role and wants to build genuine, interview-ready mastery of **Infrastructure, DevOps, and Cloud Deployment** using **100% free-tier services** (plus their existing custom domain `*.katapat.dev`).

Rather than jumping straight into AI-generated application code, this project pairs **two web applications inside one monorepo**:

1. **`apps/playbook` (Personal Build Playbook):** A Markdown-driven, mobile-first learning web app containing a complete, visual, step-by-step engineering guide covering every tool, architectural concept, command, troubleshooting note, and interview Q&A needed to build the portfolio app from scratch to production.
2. **`apps/task-tracker` (Personal Task & File Tracker):** The actual full-stack portfolio application.

**Scope of the current work (Phases 1–3):**
Plan the full monorepo and learning curriculum (Phase 1), scaffold the complete empty directory and file structure for both apps (Phase 2), and fully build, design, audit, and localize `apps/playbook` (Phase 3). The user will personally implement `apps/task-tracker` *after* Phase 3 using `apps/playbook` as their end-to-end reference.

---

## 2. Target Application Contract (`apps/task-tracker`)

Because `apps/playbook` must provide zero-gap, executable instructions for building `apps/task-tracker`, this section embeds the original project brief and fixes the exact functional contract taught across all 20 chapters.

### Core Requirements (From Original Brief)
- **User Authentication:** Register / Login / Logout / Current User with JWT.
- **Task CRUD:** Create, Read, Update, Delete personal tasks.
- **File Attachments:** Upload images and PDFs to S3-compatible object storage (`@aws-sdk/client-s3`).
- **Basic Caching:** Redis caching (optional/bonus layer with graceful degradation).
- **Tech Stack:**
  - Frontend: React + Vite + TypeScript + Tailwind CSS
  - Backend: Node.js + Express + TypeScript + Prisma
  - Testing: Vitest (+ Supertest for backend API tests)
  - Local Infra: Docker, Docker Compose, Nginx (Reverse Proxy), PostgreSQL, Redis, MinIO (local S3 parity)
  - Cloud Services (Free Tier): Vercel (Frontend), Render Docker (Backend), Neon (PostgreSQL), Upstash (Redis), Cloudflare R2 (Object Storage — with Supabase Storage S3-compatible fallback note if avoiding R2's credit card requirement), GitHub Actions (CI)

### Decided Technical Details (Referenced Consistently Across Chapters)
- **JWT Auth Transport (Decided by user — Option 1B):**
  - Uses **`HttpOnly` Cookie** (`HttpOnly; Secure` in prod; `SameSite=Lax`) with `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`.
  - Frontend uses `credentials: 'include'` on API requests; Backend CORS sets `credentials: true` with explicit allowed origin(s).
  - **Custom Domain Advantage (`*.katapat.dev`):** Production maps e.g. `tasks.katapat.dev` (Vercel) and `api.tasks.katapat.dev` (Render), sharing the same eTLD+1 (`katapat.dev`) so `Domain=.katapat.dev; SameSite=Lax; Secure; HttpOnly` works natively without third-party cookie blocking. The Playbook also includes a fallback note showing Vercel `/api/*` rewrite proxying for testing on `*.vercel.app` before DNS is attached, plus an interview comparison against `localStorage` + `Bearer` tokens.
- **Data Models *(Our call)*:**
  - `User`: `id` (UUID/CUID), `email` (unique), `passwordHash`, `name`, `createdAt`, `updatedAt`.
  - `Task`: `id`, `title`, `description?`, `status` (`TODO` | `IN_PROGRESS` | `DONE`), `priority` (`LOW` | `MEDIUM` | `HIGH`), `dueDate?`, `userId` (FK → `User`), `createdAt`, `updatedAt`. Supports filtering by `status` and basic pagination (`page`, `limit`).
  - `Attachment`: Multiple attachments per task — `id`, `taskId` (FK → `Task`, cascade delete), `fileName`, `mimeType`, `sizeBytes`, `objectKey`, `createdAt`.
- **File Upload Guardrails *(Our call)*:**
  - Private bucket (no public bucket listing).
  - **Presigned PUT URL** (`POST /api/uploads/presign`) for direct browser-to-S3/R2/MinIO uploads, followed by metadata save (`POST /api/tasks/:id/attachments`), **Presigned GET URL** (`GET /api/attachments/:id/download`) for viewing/downloading, and attachment deletion (`DELETE /api/attachments/:id` removing both DB record and S3 object).
  - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`; max size: `5 MB`.
- **Redis Caching Scope *(Our call)*:**
  - Cache-Aside on `GET /api/tasks` keyed per user + query params (`tasks:{userId}:{queryHash}`), TTL `60s`, invalidated on any task `POST`/`PATCH`/`DELETE` or attachment mutation for that user.
  - Graceful fallback: if Redis is unreachable or unconfigured, requests fall through directly to PostgreSQL without crashing.
- **Security, Health & Reliability *(Our call)*:**
  - `zod` validation for both environment variables (fail-fast startup) and HTTP payloads.
  - `helmet`, `express-rate-limit` (stricter on `/api/auth/*`), structured logging (`pino`).
  - `GET /api/health` verifying PostgreSQL connectivity (required) and Redis connectivity (reported as `ok` / `degraded`).
  - Multi-stage Dockerfiles running as a non-root user; `prisma migrate deploy` executed safely on backend container start / Render pre-deploy.

---

## 3. Goals, Non-Goals, and Anti-Goals

### Goals
- Clean monorepo (`infra-learning/`) with `AGENTS.md` recording phase rules, skill-swap protocol, and naming conventions.
- Complete empty folder & file skeleton for both `apps/playbook` and `apps/task-tracker` created in Phase 2 before writing app content/code.
- Zero-gap 7-module (20-chapter) Markdown curriculum in `apps/playbook/content/` enabling the user to build `apps/task-tracker` from start to finish and explain every architectural decision in job interviews.
- Mobile-first, clean, fast `apps/playbook` web app with 7 custom SVG architecture illustrations, Mermaid sub-diagrams, interactive `localStorage` checklists, copyable code blocks, instant search, and collapsible Interview Q&A cards.
- Two-stage design refinement: design with **`ui-ux-pro-max`** (Phase 3.2), completely remove it and audit/polish with **`impeccable`** (Phase 3.3), then localize in-place to natural **Thai** and run final QA (Phase 3.4).

### Non-Goals (Phases 1–3)
- **No implementation code inside `apps/task-tracker`** during Phases 1–3 (empty skeleton only in Phase 2).
- **No backend, auth, or database for `apps/playbook`** — 100% static client-side app using `localStorage`.
- **No recruiter marketing pages** — `apps/playbook` is explicitly a **Personal Build Playbook**.
- **No bilingual EN/TH toggle** — Phase 3.4 replaces English prose/UI in-place with Thai (decided by user — Option 2A).

### Anti-Goals
- Shallow "tool overview only" docs that omit executable commands, annotated configs, verification steps, or the *why*.
- Generic AI template UI (cliché purple-blue gradients, dense unreadable text walls, bolted-on diagrams).
- Mobile horizontal overflow on code blocks, tables, or SVG/Mermaid diagrams at 375–390px viewports.
- Leaving `ui-ux-pro-max` installed alongside `impeccable` in Phase 3.3.

---

## 4. Approaches Considered (for `apps/playbook`)

| Approach | Description | Trade-offs | Decision |
|---|---|---|---|
| **A. Custom React + Vite + TypeScript + Tailwind CSS** | Load local `.md` files via Vite `import.meta.glob`, parse frontmatter + GFM + syntax highlighting + Mermaid + custom SVG illustrations, build study checklists, search, and Interview Q&A cards. | Slightly more initial setup than a turnkey docs generator, client-side search (ideal for 20 chapters). Same stack as `task-tracker` frontend and 100% UI control for `ui-ux-pro-max` & `impeccable`. | **Selected by user** |
| **B. Astro + Tailwind CSS** | Static-first Content Collections + interactive islands. | Strong Markdown pipeline, but adds a second frontend framework (`.astro`) outside the target stack. | Rejected |
| **C. VitePress / Docusaurus** | Turnkey documentation frameworks with built-in themes. | Rigid default themes clash with custom `ui-ux-pro-max` + `impeccable` redesigns; VitePress uses Vue. | Rejected |

---

## 5. Constraints, Localization & Governance Rules

1. **Strict Phase Sequence & Checkpoints *(Checkpoint cadence: Our call)*:**
   - **Phase 1:** Approve this Design Spec → write Implementation Plan (`docs/superpowers/plans/`) → create `AGENTS.md`.
   - **Phase 2:** Create the full monorepo folder & empty file skeleton first (do not populate `apps/playbook`, `apps/task-tracker`, or `.github/workflows/ci.yml` contents yet). **Pause for quick user check.**
   - **Phase 3.1:** Populate `apps/playbook` React/Vite app + all 20 Markdown chapters in **English** first; verify `npm run build` and working navigation/checklists. **Pause for quick user check.**
   - **Phase 3.2:** Install `ui-ux-pro-max` locally → design mobile-first UI + Thai-ready typography + 7 custom SVG diagrams → visually verify in browser (mobile + desktop). **Pause for quick user check.**
   - **Phase 3.3:** Remove `ui-ux-pro-max` cleanly → install `impeccable` locally → audit & polish every screen until findings reach zero → visually verify in browser. **Pause for quick user check.**
   - **Phase 3.4:** Translate Playbook prose and UI chrome in-place to natural **Thai** → run complete QA (readability, diagrams, mobile responsiveness, content completeness against Section 2, `npm run build`).
2. **Naming & Structural Change Rule *(Supporting file exemption: Our call)*:**
   - Any top-level folder rename, chapter rename/addition, or architectural change beyond Section 6 must be proposed to the user before executing.
   - Routine generated/supporting files inside `apps/playbook` (`package-lock.json`, `src/vite-env.d.ts`, `src/data/glossary.ts`, and internal UI helper sub-components/hooks extracted during Phase 3.2–3.3) are pre-authorized without halting for approval.
3. **Skill Discovery, Install & Cleanup Protocol *(Our call — verified against Antigravity customization rules)*:**
   - Antigravity discovers workspace-local skills under **`.agents/skills/<skill-name>/SKILL.md`** at the repo root (and project rules in **`AGENTS.md`**).
   - **Phase 3.2 install:** Install `ui-ux-pro-max` from `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill` via `npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max` (or `uipro init`), ensuring its `SKILL.md` and assets live strictly under `.agents/skills/ui-ux-pro-max/` (cleaning up any extra agent folders like `.claude/` or `.cursor/` if generated).
   - **Phase 3.3 swap:** Delete `.agents/skills/ui-ux-pro-max/` completely and verify zero files remain before installing `impeccable` from `pbakaus/impeccable` via `npx skills add pbakaus/impeccable` (or `npx impeccable install` targeting local project `.agents/skills/`).
   - **Git & Post-3.3 Policy:** Add `.agents/skills/` to root `.gitignore` (so third-party design skills do not bloat git history), and keep `impeccable` installed locally (or remove if desired after Phase 3.4; documented in `AGENTS.md`).
4. **Language & Typography Policy (Decided by user — Option 2A):**
   - Structure, file/folder names, CLI commands, env vars, code blocks, and standard technical terms remain in **English**.
   - Phase 3.1–3.3 author Playbook prose & UI in English; Phase 3.4 replaces prose & UI **in-place with natural Thai** (keeping standard English tech vocabulary such as *Reverse Proxy*, *Presigned URL*, *HttpOnly Cookie*, *Multi-stage Build*, *Cold Start*).
   - **Diagram labels & Interview Q&A *(Our call)*:** SVG/Mermaid diagrams use concise English technical labels (with Thai subtitles/captions below each diagram in Phase 3.4) so diagrams stay visually crisp and unclipped; Interview Q&A cards display the English interview question/keywords alongside clear Thai explanation & model answers so the user can rehearse for both Thai and English interviews.
   - Phase 3.2 configures Thai + Latin fonts (`IBM Plex Sans Thai` or `Noto Sans Thai` paired with a clean Latin sans/display font + `JetBrains Mono`) and Thai-friendly body line-height (`1.75–1.85`) upfront.
5. **CI & Playbook Hosting Hygiene *(Our call)*:**
   - `.github/workflows/ci.yml` is created as an empty file in Phase 2. In Phase 3.1/3.4, it runs `apps/playbook` typecheck (`tsc --noEmit`) and production build (`npm run build`) only — keeping CI green while `apps/task-tracker` is still an empty skeleton — with commented/ready job blocks for `apps/task-tracker` to enable in Phase 4.
   - Include `apps/playbook/vercel.json` with SPA rewrite (`/(.*) -> /index.html`) so `apps/playbook` works seamlessly both locally (`npm run dev`) AND if deployed to Vercel (e.g., `playbook.katapat.dev`) for convenient mobile reading without 404 errors on refresh.
6. **Browser-Safe Markdown Pipeline:** Use a lightweight browser-safe YAML frontmatter parser (no Node-only `Buffer` dependency in Vite client bundles).

---

## 6. Monorepo & File Structure (Phase 2 Blueprint)

Naming approved as **`apps/playbook`** and **`apps/task-tracker`** under `/Users/katapatsup/Documents/Research/infra-learning`.

```text
infra-learning/
├── AGENTS.md                                      # Phase rules, conventions, skill-swap protocol (populated in Phase 1)
├── README.md                                      # Monorepo overview & quick links (empty in Phase 2, populated in Phase 3)
├── .gitignore                                     # Root gitignore (ignores node_modules, .env, .agents/skills/, dist)
├── .github/
│   └── workflows/
│       └── ci.yml                                 # Empty in Phase 2; Playbook build check in Phase 3; Task Tracker CI in Phase 4
├── docs/
│   └── superpowers/
│       ├── specs/
│       │   └── 2026-12-08-infra-learning-playbook-design.md
│       └── plans/
│           └── 2026-12-08-infra-learning-playbook-plan.md
└── apps/
    ├── playbook/                                  # Personal Build Playbook Web App (Empty files in Phase 2; built in Phase 3)
    │   ├── index.html
    │   ├── package.json
    │   ├── tsconfig.json
    │   ├── vite.config.ts
    │   ├── vercel.json                            # SPA rewrite for optional mobile hosting (e.g., playbook.katapat.dev)
    │   ├── public/
    │   │   └── favicon.svg
    │   ├── content/                               # 7 Modules, 20 Markdown Chapters
    │   │   ├── 00-roadmap/
    │   │   │   ├── 01-system-architecture.md
    │   │   │   ├── 02-prerequisites-and-setup.md
    │   │   │   └── 03-monorepo-and-workflow.md
    │   │   ├── 01-local-backend/
    │   │   │   ├── 01-express-typescript-foundation.md
    │   │   │   ├── 02-prisma-and-postgresql.md
    │   │   │   ├── 03-jwt-authentication.md
    │   │   │   └── 04-task-crud-and-testing.md
    │   │   ├── 02-local-frontend/
    │   │   │   ├── 01-react-vite-tailwind-setup.md
    │   │   │   └── 02-task-ui-and-file-upload-ux.md
    │   │   ├── 03-storage-and-caching/
    │   │   │   ├── 01-s3-presigned-url-uploads.md
    │   │   │   └── 02-redis-caching-patterns.md
    │   │   ├── 04-containers-and-nginx/
    │   │   │   ├── 01-docker-fundamentals-and-multistage.md
    │   │   │   ├── 02-nginx-reverse-proxy.md
    │   │   │   └── 03-docker-compose-local-parity.md
    │   │   ├── 05-cloud-and-deployment/
    │   │   │   ├── 01-cloud-data-services.md
    │   │   │   ├── 02-deploy-backend-render.md
    │   │   │   └── 03-deploy-frontend-vercel.md
    │   │   └── 06-cicd-and-interviews/
    │   │       ├── 01-github-actions-ci.md
    │   │       ├── 02-production-checklist-and-readme.md
    │   │       └── 03-interview-playbook.md
    │   └── src/
    │       ├── main.tsx
    │       ├── App.tsx
    │       ├── index.css
    │       ├── vite-env.d.ts
    │       ├── types/
    │       │   └── playbook.ts
    │       ├── data/
    │       │   └── glossary.ts                    # Structured ports, env vars, tools & CLI quick reference
    │       ├── lib/
    │       │   ├── frontmatter.ts                 # Browser-safe YAML frontmatter parser
    │       │   ├── content.ts                     # Vite glob loader, module ordering, search index
    │       │   └── progress.ts                    # localStorage progress & checklist persistence
    │       ├── components/
    │       │   ├── layout/
    │       │   │   ├── AppShell.tsx
    │       │   │   ├── SidebarNav.tsx
    │       │   │   ├── MobileDrawer.tsx
    │       │   │   └── TableOfContents.tsx
    │       │   ├── markdown/
    │       │   │   ├── MarkdownRenderer.tsx
    │       │   │   ├── CodeBlock.tsx
    │       │   │   ├── CalloutBlock.tsx
    │       │   │   └── MermaidDiagram.tsx
    │       │   ├── diagrams/
    │       │   │   ├── DiagramRegistry.tsx
    │       │   │   ├── SystemTopologyDiagram.tsx
    │       │   │   ├── PresignedUploadDiagram.tsx
    │       │   │   ├── CacheAsideDiagram.tsx
    │       │   │   ├── MultiStageDockerDiagram.tsx
    │       │   │   ├── NginxProxyDiagram.tsx
    │       │   │   ├── ComposeNetworkDiagram.tsx
    │       │   │   └── CiCdPipelineDiagram.tsx
    │       │   └── learning/
    │       │       ├── ChecklistCard.tsx
    │       │       ├── InterviewQA.tsx
    │       │       ├── SearchModal.tsx
    │       │       └── ProgressBar.tsx
    │       └── pages/
    │           ├── HomePage.tsx
    │           ├── ChapterPage.tsx
    │           └── GlossaryPage.tsx
    └── task-tracker/                              # Portfolio App Skeleton (Empty files in Phase 2; user builds after Phase 3)
        ├── README.md
        ├── .env.example
        ├── docker-compose.yml
        ├── nginx/
        │   └── nginx.conf
        ├── backend/
        │   ├── Dockerfile
        │   ├── .dockerignore
        │   ├── .env.example
        │   ├── package.json
        │   ├── tsconfig.json
        │   ├── vitest.config.ts
        │   ├── prisma/
        │   │   ├── schema.prisma
        │   │   └── seed.ts
        │   └── src/
        │       ├── server.ts
        │       ├── app.ts
        │       ├── config/
        │       │   ├── env.ts
        │       │   ├── prisma.ts
        │       │   ├── redis.ts
        │       │   └── s3.ts
        │       ├── middleware/
        │       │   ├── auth.middleware.ts
        │       │   ├── error.middleware.ts
        │       │   └── validate.middleware.ts
        │       ├── routes/
        │       │   ├── health.routes.ts
        │       │   ├── auth.routes.ts
        │       │   ├── task.routes.ts
        │       │   └── upload.routes.ts
        │       ├── controllers/
        │       │   ├── auth.controller.ts
        │       │   ├── task.controller.ts
        │       │   └── upload.controller.ts
        │       ├── services/
        │       │   ├── auth.service.ts
        │       │   ├── task.service.ts
        │       │   └── storage.service.ts
        │       └── __tests__/
        │           ├── health.test.ts
        │           └── tasks.test.ts
        └── frontend/
            ├── Dockerfile
            ├── .dockerignore
            ├── .env.example
            ├── index.html
            ├── package.json
            ├── tsconfig.json
            ├── vite.config.ts
            ├── vercel.json
            └── src/
                ├── main.tsx
                ├── App.tsx
                ├── index.css
                ├── lib/
                │   └── api.ts
                ├── context/
                │   └── AuthContext.tsx
                ├── components/
                │   ├── TaskForm.tsx
                │   ├── TaskList.tsx
                │   └── FileUploader.tsx
                ├── pages/
                │   ├── LoginPage.tsx
                │   ├── RegisterPage.tsx
                │   └── DashboardPage.tsx
                └── __tests__/
                    └── TaskList.test.tsx
```

---

## 7. Playbook Curriculum & Chapter Contract

### Standard Chapter Structure
Every `.md` chapter uses structured frontmatter (`id`, `module`, `moduleTitle`, `order`, `title`, `subtitle`, `estimatedMinutes`, `difficulty`, `tools[]`, `diagram?`, `checklist[]`) followed by 6 consistent sections:
1. **Why This Matters (Mental Model)**
2. **Tools & Core Concepts**
3. **Step-by-Step Build Guide** (exact commands, file paths matching `apps/task-tracker/`, annotated code/configs)
4. **Verification Checkpoint** (command/request + expected output)
5. **Common Pitfalls & Troubleshooting**
6. **Interview Deep-Dive (Q&A)** (2–4 collapsible Q&A items)

### 7-Module Curriculum Map (20 Chapters)

| Module | Chapters | Core Focus & Visual Diagrams |
|---|---|---|
| **00 — Roadmap** | `01-system-architecture`<br>`02-prerequisites-and-setup`<br>`03-monorepo-and-workflow` | Full Local vs Cloud topology (**SystemTopologyDiagram**), free-tier account setup (Neon, Upstash, Cloudflare R2 + Supabase Storage fallback, Vercel, Render, custom domain `*.katapat.dev`), 12-Factor `.env` discipline. |
| **01 — Local Backend** | `01-express-typescript-foundation`<br>`02-prisma-and-postgresql`<br>`03-jwt-authentication`<br>`04-task-crud-and-testing` | Express + TS, Zod env/payload validation, `helmet`, rate limiting, `pino`, `/api/health`; Prisma `User`/`Task`/`Attachment` schema & migrations; JWT via **`HttpOnly` Cookie** (`SameSite=Lax`, `/auth/me`, `/auth/logout` + `localStorage` comparison); Task CRUD + Vitest/Supertest. |
| **02 — Local Frontend** | `01-react-vite-tailwind-setup`<br>`02-task-ui-and-file-upload-ux` | React + Vite + TS + Tailwind, API client with `credentials: 'include'` & `VITE_API_URL`, auth context & protected routes; Task Dashboard, attachment upload progress, Render cold-start UX handling, Vitest UI tests. |
| **03 — Storage & Caching** | `01-s3-presigned-url-uploads`<br>`02-redis-caching-patterns` | S3-compatible storage, **Presigned PUT/GET URL** flow (**PresignedUploadDiagram**), 5 MB & image/PDF guardrails, MinIO local setup & CORS; Redis Cache-Aside (**CacheAsideDiagram**), 60s TTL, invalidation, graceful fallback. |
| **04 — Containers & Nginx** | `01-docker-fundamentals-and-multistage`<br>`02-nginx-reverse-proxy`<br>`03-docker-compose-local-parity` | Layer caching, multi-stage Dockerfiles & non-root user (**MultiStageDockerDiagram**); Nginx `/` & `/api` routing, proxy & cookie forwarding headers, Local Nginx vs Cloud Edge (**NginxProxyDiagram**); 6-service Docker Compose, bridge DNS, volumes, `HEALTHCHECK` (**ComposeNetworkDiagram**). |
| **05 — Cloud & Deployment** | `01-cloud-data-services`<br>`02-deploy-backend-render`<br>`03-deploy-frontend-vercel` | Neon (pooled vs direct URLs), Upstash (TLS Redis), Cloudflare R2 (buckets, tokens, CORS + Supabase Storage fallback) swapped strictly via `.env`; Render Docker deployment + `prisma migrate deploy` + `api.tasks.katapat.dev` + `HttpOnly` cookie domain config + cold starts; Vercel monorepo deploy (`tasks.katapat.dev`) + SPA rewrites + optional `/api/*` rewrite fallback + CORS alignment. |
| **06 — CI/CD & Interviews** | `01-github-actions-ci`<br>`02-production-checklist-and-readme`<br>`03-interview-playbook` | GitHub Actions lint + `tsc --noEmit` + Vitest + Docker build check (**CiCdPipelineDiagram**); End-to-end smoke test & portfolio README blueprint; Comprehensive 60-second interview answer playbook (English terms/questions + Thai model answers). |

---

## 8. Playbook Web App UX Requirements

- **Routes:** `/` (`HomePage` — roadmap overview, overall progress bar, resume button), `/chapter/:module/:slug` (`ChapterPage` — diagram, Markdown prose, interactive `ChecklistCard`, collapsible `InterviewQA`, prev/next), `/glossary` (`GlossaryPage` — ports, env vars, tools, CLI cheat sheet).
- **Interactive Features:** `localStorage` checklist & completion persistence, `Cmd/Ctrl + K` instant client-side search across titles/tools/headings, syntax-highlighted code blocks with filename badge & one-click copy, collapsible Q&A cards, responsive SVG & Mermaid diagrams.
- **Mobile-First:** Single-column mobile reading (`< 768px`) with sticky top bar + `MobileDrawer`, horizontal scrolling strictly contained inside code blocks/tables/diagrams (zero page-level overflow), minimum 44×44px touch targets; desktop (`>= 1024px`) adds persistent left `SidebarNav` and right `TableOfContents` with `65–75ch` reading width.

---

## 9. Decisions Left to the Builder

- Exact npm package versions and Tailwind v3 vs v4 configuration inside `apps/playbook`
- Exact syntax highlighting engine (`shiki`, `highlight.js`, or `prism-react-renderer`) supporting `bash`, `ts`, `tsx`, `dockerfile`, `nginx`, `yaml`, `prisma`, `json`, and `sql`
- Exact `localStorage` key schema for progress persistence
- Exact color palette, visual motif, and SVG geometry (guided by `ui-ux-pro-max` in Phase 3.2 and refined by `impeccable` in Phase 3.3)
- Exact package manager inside `apps/playbook` (`npm` by default)
