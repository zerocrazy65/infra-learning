# AGENTS.md — Infra-Learning Monorepo Governance & Plan

This repository houses two web applications designed for mastering **Infrastructure, DevOps, and Cloud Deployment** using 100% free-tier services (plus custom domain `*.katapat.dev`):

1. **`apps/playbook`** — Personal Build Playbook web app (React + Vite + TypeScript + Tailwind CSS) that renders local Markdown chapters (`apps/playbook/content/`), interactive study checklists (`localStorage`), SVG/Mermaid diagrams, and interview Q&A.
2. **`apps/task-tracker`** — Personal Task & File Tracker full-stack portfolio app (React + Express + Prisma + Docker/Nginx + Neon + Upstash + Cloudflare R2 + Vercel + Render + GitHub Actions).

---

## Authoritative Plan & Spec Documents

- **Design Spec:** `docs/superpowers/specs/2026-12-08-infra-learning-playbook-design.md`
- **Implementation Plan:** `docs/superpowers/plans/2026-12-08-infra-learning-playbook-plan.md`

---

## Phase Tracker

| Phase | Scope | Status |
|---|---|---|
| **Phase 1** | Overall architecture, curriculum design, folder naming, spec & plan, `AGENTS.md` | Completed |
| **Phase 2** | Complete empty monorepo folder & 0-byte file skeleton (`apps/playbook` + `apps/task-tracker`) | Completed |
| **Phase 3.1** | Build `apps/playbook` core app + author all 20 English Markdown chapters + tests + CI | Completed |
| **Phase 3.2** | Install `ui-ux-pro-max` in `.agents/skills/`, redesign mobile-first UI + Thai-ready typography + SVG illustrations | Completed |
| **Phase 3.3** | Remove `ui-ux-pro-max` completely, install `impeccable` in `.agents/skills/`, audit & polish | Completed |
| **Phase 3.4** | Translate Playbook prose & UI in-place to natural Thai + comprehensive final QA | Completed |
| **Phase 4** | User builds `apps/task-tracker` step-by-step using `apps/playbook` | Next (User-led) |

---

## Mandatory Working Rules

1. **Empty `apps/task-tracker` Boundary (Phases 1–3):**
   - Do **not** write implementation code inside `apps/task-tracker/` during Phases 1–3. All 53 files under `apps/task-tracker/` stay 0-byte placeholders until Phase 4.
2. **Naming & Structural Changes:**
   - Any rename or addition of top-level directories, app names, or Playbook chapters must be proposed to and approved by the user first.
   - Routine supporting files inside `apps/playbook` (`package-lock.json`, `src/vite-env.d.ts`, `src/data/glossary.ts`, test files, and internal UI helper sub-components) are pre-authorized.
3. **Design Skill Swap Protocol (Phase 3.2 → 3.3):**
   - Antigravity workspace skills live strictly under `.agents/skills/<skill-name>/SKILL.md` (gitignored).
   - **Phase 3.2:** Install `ui-ux-pro-max` (`npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max`) into `.agents/skills/ui-ux-pro-max/`, removing any stray `.claude/`, `.cursor/`, or `.windsurf/` directories.
   - **Phase 3.3:** Delete `.agents/skills/ui-ux-pro-max/` completely and verify zero files remain **before** installing `impeccable` (`npx skills add pbakaus/impeccable` or `npx impeccable install`) into `.agents/skills/`. Never keep both installed at once.
4. **Language & Typography Rules:**
   - Directory names, file names, CLI commands, env vars, code blocks, and standard engineering terms remain in **English**.
   - Phase 3.1–3.3 author Playbook content in **English** first; Phase 3.4 replaces prose and UI **in-place with natural Thai** (no bilingual toggle).
   - SVG/Mermaid diagrams keep concise English technical labels with Thai captions below in Phase 3.4. Interview Q&A cards pair English interview keywords/questions with clear Thai explanations and model answers.
   - Phase 3.2 configures Thai + Latin font pairing (`IBM Plex Sans Thai` / `Noto Sans Thai` + Latin display/sans + `JetBrains Mono`) and Thai-friendly line-height (`1.75–1.85`) upfront.
5. **Checkpoints & Git Push:**
   - Pause briefly for user confirmation after Phase 2, Phase 3.1, Phase 3.2, Phase 3.3, and Phase 3.4.
   - Once the user confirms a checkpoint (and `origin` remote is configured), commit any pending updates and `git push origin main` immediately.

---

## `apps/task-tracker` Technical Contract (Referenced Across All 20 Chapters)

- **Auth:** JWT in **`HttpOnly` Cookie** (`HttpOnly; Secure; SameSite=Lax`, `Domain=.katapat.dev` across `tasks.katapat.dev` ↔ `api.tasks.katapat.dev`, plus Vercel `/api/*` rewrite proxy fallback note). Endpoints: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`. Frontend uses `credentials: 'include'`; Backend CORS uses `credentials: true`.
- **Models (Prisma/PostgreSQL):**
  - `User`: `id`, `email` (unique), `passwordHash`, `name`, `createdAt`, `updatedAt`
  - `Task`: `id`, `title`, `description?`, `status` (`TODO` | `IN_PROGRESS` | `DONE`), `priority` (`LOW` | `MEDIUM` | `HIGH`), `dueDate?`, `userId`, `createdAt`, `updatedAt` (filtering + pagination)
  - `Attachment`: multiple per task (`id`, `taskId`, `fileName`, `mimeType`, `sizeBytes`, `objectKey`, `createdAt`)
- **Object Storage:** Private bucket, **Presigned PUT** (`POST /api/uploads/presign`), metadata save (`POST /api/tasks/:id/attachments`), **Presigned GET** (`GET /api/attachments/:id/download`), delete (`DELETE /api/attachments/:id`). Allowed MIME: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`; max `5 MB`. Local **MinIO** → Cloud **Cloudflare R2** (with Supabase Storage S3 fallback note).
- **Redis Caching:** Cache-Aside on `GET /api/tasks` (`tasks:{userId}:{queryHash}`, TTL `60s`), invalidated on write/delete, graceful fallback to PostgreSQL if Redis fails.
- **Security & Ops:** `zod` fail-fast env + payload validation, `helmet`, `express-rate-limit`, `pino`, `GET /api/health` (DB required + Redis `ok`/`degraded`), multi-stage non-root Dockerfiles, `prisma migrate deploy` on boot/release, 6-service Docker Compose (`nginx`, `frontend`, `backend`, `postgres`, `redis`, `minio`), GitHub Actions CI (lint, `tsc --noEmit`, Vitest, Docker build).
