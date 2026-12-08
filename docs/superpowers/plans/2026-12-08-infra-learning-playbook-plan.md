# Infra-Learning Monorepo & Personal Build Playbook Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `infra-learning` monorepo containing the empty skeleton for `apps/task-tracker` and a fully designed, audited, Thai-localized, mobile-first Personal Build Playbook web app (`apps/playbook`) with 20 end-to-end chapters and 7 architectural diagrams.

**Architecture:** A single monorepo with `AGENTS.md` and `docs/` at root, `apps/playbook` built as a static React + Vite + TypeScript + Tailwind CSS Markdown reader loading local `.md` files via Vite `import.meta.glob` with `localStorage` progress persistence, and `apps/task-tracker` created solely as an empty folder/file skeleton during Phase 2 so the user can build it afterward using the Playbook.

**Tech Stack:** React 19, Vite, TypeScript, Tailwind CSS, React Router, `react-markdown`, `remark-gfm`, syntax highlighting, Mermaid, Lucide icons, Vitest, GitHub Actions, project-local `ui-ux-pro-max` (Phase 3.2) and `impeccable` (Phase 3.3).

**Spec:** [2026-12-08-infra-learning-playbook-design.md](file:///Users/katapatsup/Documents/Research/infra-learning/docs/superpowers/specs/2026-12-08-infra-learning-playbook-design.md)

---

## Global Constraints

- Workspace root: `/Users/katapatsup/Documents/Research/infra-learning`.
- Two apps under `apps/`: `apps/playbook` and `apps/task-tracker`.
- **Phase 2 strict empty-skeleton rule:** Create every directory and 0-byte empty file under `apps/playbook/`, `apps/task-tracker/`, `README.md`, and `.github/workflows/ci.yml` first before populating any `apps/playbook` code or content.
- **No implementation code in `apps/task-tracker`** during Phases 1–3; all files under `apps/task-tracker/` remain 0 bytes through Task 8.
- **Target `apps/task-tracker` technical contract taught across all 20 chapters:**
  - Auth: JWT via **`HttpOnly` Cookie** (`HttpOnly; Secure; SameSite=Lax`, `Domain=.katapat.dev` across `tasks.katapat.dev` ↔ `api.tasks.katapat.dev`, plus Vercel `/api/*` rewrite fallback note), endpoints `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, frontend `credentials: 'include'`, backend CORS `credentials: true`.
  - Data models: `User`, `Task` (`status`: `TODO`/`IN_PROGRESS`/`DONE`, `priority`: `LOW`/`MEDIUM`/`HIGH`, `dueDate?`, filtering + pagination), `Attachment` (multiple per task).
  - File uploads: Private bucket, Presigned PUT (`POST /api/uploads/presign`), metadata save (`POST /api/tasks/:id/attachments`), Presigned GET (`GET /api/attachments/:id/download`), delete (`DELETE /api/attachments/:id`), allowed MIME `image/jpeg`, `image/png`, `image/webp`, `application/pdf`, max `5 MB`, local MinIO parity + Cloudflare R2 (with Supabase Storage S3 fallback note).
  - Redis caching: Cache-Aside on `GET /api/tasks` (`tasks:{userId}:{queryHash}`, TTL `60s`, invalidated on write/delete, graceful fallback if Redis is down).
  - Security & Ops: `zod` env + payload validation, `helmet`, `express-rate-limit`, `pino`, `GET /api/health` checking DB (required) + Redis (`ok`/`degraded`), multi-stage non-root Dockerfiles, `prisma migrate deploy` on start/release, 6-service Docker Compose (`nginx`, `frontend`, `backend`, `postgres`, `redis`, `minio`).
- **Browser-safe Markdown pipeline:** Zero Node `Buffer`-dependent frontmatter parsers in Vite client bundles.
- **Skill swap discipline:** Install design skills strictly inside `.agents/skills/` (gitignored). Phase 3.2 uses `ui-ux-pro-max`; Phase 3.3 removes `.agents/skills/ui-ux-pro-max` with zero remnants before installing `impeccable`.
- **Language & Typography:** Author Phase 3.1–3.3 in English; Phase 3.4 translates prose and UI in-place to natural Thai (keeping English tech terms, code, commands, file paths, concise English SVG diagram labels with Thai captions, and English interview question terms + Thai model answers). Configure Thai + Latin typography (`IBM Plex Sans Thai` / `Noto Sans Thai` + Latin display/sans + `JetBrains Mono`, line-height `1.75–1.85`) in Phase 3.2.
- **Structural change rule:** Propose top-level/chapter renames or additions to the user first; routine files (`package-lock.json`, `src/vite-env.d.ts`, `src/data/glossary.ts`, internal helper sub-components) are pre-authorized.
- **Checkpoints:** Pause briefly for user confirmation after Task 2 (Phase 2), Task 5 (Phase 3.1), Task 6 (Phase 3.2), Task 7 (Phase 3.3), and Task 8 (Phase 3.4).

---

## Review Focus

1. **Corrupted or blocked `localStorage`:** Non-JSON values or `SecurityError` in `localStorage` must fall back cleanly to empty progress without crashing `apps/playbook` (pinned in Task 3).
2. **Browser frontmatter edge cases:** CRLF (`\r\n`) line endings, colons inside quoted strings, and YAML lists (`tools`, `checklist`) must parse accurately without Node `Buffer` (pinned in Task 3).
3. **Unknown or refreshed deep routes:** Navigating to `/chapter/invalid/slug` must render an in-app Not Found view with a link back home, and `vercel.json` must rewrite SPA paths to `/index.html` (pinned in Task 5).
4. **Mobile horizontal overflow & Thai typography (`375px`):** Long CLI commands, Markdown tables, and SVG/Mermaid diagrams must scroll inside their own containers with zero document-level overflow (`scrollWidth <= clientWidth`), and Thai vowels/tone marks must not clip (pinned in Task 6 & Task 8).
5. **Skill conflict remnants in Phase 3.3:** `.agents/skills/ui-ux-pro-max` (and any stray `.claude`/`.cursor` dirs) must be verified absent before installing `impeccable` (pinned in Task 7).

---

### Task 1: Phase 1 Governance (`AGENTS.md`, `.gitignore`, Git Init)

**Files:**
- Create: `AGENTS.md`
- Create: `.gitignore`

**Interfaces:**
- Produces: Git repository root with governance rules (`AGENTS.md`) and `.gitignore` protecting `.agents/skills/`, `.env`, `node_modules/`, and `dist/`.

- [ ] **Step 1: Initialize Git repository at workspace root**

Run: `git init` in `/Users/katapatsup/Documents/Research/infra-learning`
Expected: Initialized empty Git repository.

- [ ] **Step 2: Create `.gitignore`**

Ignore `node_modules/`, `dist/`, `.env`, `.env.local`, `.env.*.local`, `.DS_Store`, `coverage/`, `.agents/skills/`, `.claude/`, `.cursor/`, `.windsurf/`, and `*.log`.

- [ ] **Step 3: Create `AGENTS.md`**

Document:
- Monorepo purpose (`apps/playbook` vs `apps/task-tracker`) and link to the Design Spec and Implementation Plan.
- Phase status tracker (Phase 1, 2, 3.1, 3.2, 3.3, 3.4, Phase 4 User Implementation).
- Strict rules: Phase 2 empty-skeleton rule, no `apps/task-tracker` code during Phases 1–3, naming/structure approval rule, EN → TH localization rules, and the exact `.agents/skills/` swap protocol (`ui-ux-pro-max` → remove completely → `impeccable`).
- Compact summary of the `apps/task-tracker` technical contract (`HttpOnly` cookie + `*.katapat.dev`, Prisma models, Presigned URLs, Redis cache-aside, 6-service Compose).

- [ ] **Step 4: Verify files and commit**

Run: `git status`
Expected: Tracks `AGENTS.md`, `.gitignore`, and `docs/superpowers/`.

```bash
git add .gitignore AGENTS.md docs/superpowers/
git commit -m "docs: add phase 1 design spec, implementation plan, and AGENTS.md"
```

---

### Task 2: Phase 2 — Complete Empty Monorepo Skeleton

**Files:**
- Create (all 0 bytes): Every file listed in Section 6 of the Design Spec under `README.md`, `.github/workflows/ci.yml`, `apps/playbook/**`, and `apps/task-tracker/**`.

**Interfaces:**
- Produces: Complete directory and 0-byte placeholder file tree for both `apps/playbook` (including all 20 chapter `.md` files, `vercel.json`, `src/data/glossary.ts`, `src/vite-env.d.ts`, `src/types/playbook.ts`, `src/lib/*`, `src/components/**`, `src/pages/*`) and `apps/task-tracker` (`README.md`, `.env.example`, `docker-compose.yml`, `nginx/`, `backend/**`, `frontend/**`).

- [ ] **Step 1: Create all directories and 0-byte placeholder files matching Design Spec Section 6**

Use `mkdir -p` and `touch` for every path in Section 6 of the Design Spec (`README.md`, `.github/workflows/ci.yml`, all files in `apps/playbook/`, and all files in `apps/task-tracker/`).

- [ ] **Step 2: Verify exact file structure and confirm 0-byte requirement**

Run: `find apps README.md .github -type f -size +0c`
Expected: Empty output (0 non-empty files).

Run: `find apps/playbook -type f | wc -l`
Expected: `58`

Run: `find apps/playbook/content -name "*.md" | wc -l`
Expected: `20`

Run: `find apps/task-tracker -type f | wc -l`
Expected: `53`

- [ ] **Step 3: Commit Phase 2 skeleton**

```bash
git add README.md .github/ apps/
git commit -m "chore: scaffold complete empty monorepo structure for phase 2"
```

- [ ] **Step 4: Checkpoint 1 — Update `AGENTS.md` (Phase 2 Done) and confirm with user before starting Phase 3**

---

### Task 3: Phase 3.1a — Playbook Tooling, Browser-Safe Parser, Content Loader, Progress & Unit Tests

**Files:**
- Populate: `apps/playbook/package.json`, `apps/playbook/tsconfig.json`, `apps/playbook/vite.config.ts`, `apps/playbook/index.html`, `apps/playbook/vercel.json`, `apps/playbook/public/favicon.svg`, `apps/playbook/src/vite-env.d.ts`, `apps/playbook/src/types/playbook.ts`, `apps/playbook/src/lib/frontmatter.ts`, `apps/playbook/src/lib/content.ts`, `apps/playbook/src/lib/progress.ts`, `apps/playbook/src/data/glossary.ts`
- Test: `apps/playbook/src/lib/__tests__/frontmatter.test.ts`, `apps/playbook/src/lib/__tests__/progress.test.ts`, `apps/playbook/src/lib/__tests__/content.test.ts`

**Interfaces:**
- Produces:
  - `src/types/playbook.ts`:
    - `export type Difficulty = 'beginner' | 'intermediate' | 'advanced';`
    - `export type DiagramKey = 'system-topology' | 'presigned-upload' | 'cache-aside' | 'multi-stage-docker' | 'nginx-proxy' | 'compose-network' | 'cicd-pipeline';`
    - `export interface ChapterFrontmatter { id: string; module: string; moduleTitle: string; order: number; title: string; subtitle: string; estimatedMinutes: number; difficulty: Difficulty; tools: string[]; diagram?: DiagramKey; checklist: string[]; }`
    - `export interface HeadingItem { id: string; text: string; level: 2 | 3; }`
    - `export interface Chapter extends ChapterFrontmatter { slug: string; path: string; body: string; headings: HeadingItem[]; }`
    - `export interface ModuleGroup { id: string; title: string; order: number; chapters: Chapter[]; }`
    - `export interface ProgressState { checked: Record<string, boolean[]>; lastVisitedPath: string | null; }`
  - `src/lib/frontmatter.ts`: `export function parseFrontmatter(raw: string): { data: Record<string, unknown>; content: string }`
  - `src/lib/progress.ts`: `export function loadProgress(): ProgressState`, `export function saveProgress(state: ProgressState): void`, `export function toggleChecklistItem(state: ProgressState, chapterId: string, index: number, total: number): ProgressState`, `export function getChapterCompletion(state: ProgressState, chapter: Chapter): { done: number; total: number; isComplete: boolean }`
  - `src/lib/content.ts`: `export function getAllChapters(): Chapter[]`, `export function getModules(): ModuleGroup[]`, `export function getChapterByRoute(moduleId: string, slug: string): Chapter | undefined`, `export function getAdjacentChapters(chapterId: string): { prev: Chapter | null; next: Chapter | null }`, `export function searchChapters(query: string): Chapter[]`
  - `src/data/glossary.ts`: `export interface GlossaryEntry { term: string; category: 'tool' | 'port' | 'env' | 'command'; summary: string; example?: string; chapterPath: string; }`, `export const GLOSSARY_ENTRIES: GlossaryEntry[]`

- [ ] **Step 1: Populate `apps/playbook` config files and install dependencies**

Configure `package.json` with scripts `dev`, `build`, `preview`, `typecheck` (`tsc --noEmit`), and `test` (`vitest run`), dependencies (`react`, `react-dom`, `react-router-dom`, `react-markdown`, `remark-gfm`, `rehype-highlight`, `highlight.js`, `mermaid`, `lucide-react`), and devDependencies (`vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `jsdom`, `@testing-library/react`).
Configure `vercel.json` with `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`.
Run: `cd apps/playbook && npm install`
Expected: Clean install with exit code 0.

- [ ] **Step 2: Write `src/types/playbook.ts` and failing tests for `frontmatter.ts` and `progress.ts`**

`src/lib/__tests__/frontmatter.test.ts` asserts:
- Standard LF frontmatter parses scalars (`id`, `order` as number, `estimatedMinutes` as number) and string arrays (`tools`, `checklist`).
- CRLF (`\r\n`) frontmatter parses identically (Review Focus #2).
- Colons inside quoted strings (e.g., `subtitle: "Auth: HttpOnly Cookie & CORS"`) preserve the full string (Review Focus #2).
- Inline arrays (`tools: ["Docker", "Nginx"]`) and block `- item` arrays both parse to `string[]`.

`src/lib/__tests__/progress.test.ts` asserts:
- `loadProgress()` returns `{ checked: {}, lastVisitedPath: null }` when `localStorage` contains malformed JSON or throws `SecurityError` (Review Focus #1).
- `toggleChecklistItem()` toggles index `i` immutably and `getChapterCompletion()` reports `isComplete: true` only when all checklist items are checked.

- [ ] **Step 3: Run tests to verify failure**

Run: `cd apps/playbook && npm test`
Expected: FAIL because `frontmatter.ts` and `progress.ts` are empty.

- [ ] **Step 4: Implement `src/lib/frontmatter.ts`, `src/lib/progress.ts`, `src/lib/content.ts`, and `src/data/glossary.ts`**

- `frontmatter.ts`: Pure TypeScript parser handling `---` fences, `\r\n` normalization, quoted strings with colons, numbers, inline `[...]` arrays, and multi-line `- ` lists without Node `Buffer`.
- `progress.ts`: Safe `try/catch` wrapper around `window.localStorage` using key `infra-learning-playbook-progress-v1`.
- `content.ts`: Loads `../../content/**/*.md` via `import.meta.glob(..., { query: '?raw', import: 'default', eager: true })`, extracts H2/H3 headings with deterministic slug IDs, sorts chapters by `order`, groups into `ModuleGroup[]`, provides `searchChapters(query)` matching title, subtitle, tools, and headings (case-insensitive).
- `glossary.ts`: Comprehensive quick reference covering all stack tools, local ports (`80`, `3000`/`5173`, `4000`, `5432`, `6379`, `9000`, `9001`), required `.env` keys (`DATABASE_URL`, `DIRECT_URL`, `REDIS_URL`, `JWT_SECRET`, `COOKIE_DOMAIN`, `S3_*`, `CORS_ORIGIN`, `VITE_API_URL`), and essential Docker/Prisma/Git CLI commands.

- [ ] **Step 5: Run tests and typecheck**

Run: `cd apps/playbook && npm test && npm run typecheck`
Expected: All unit tests PASS, `tsc --noEmit` exits 0.

- [ ] **Step 6: Commit**

```bash
git add apps/playbook/
git commit -m "feat(playbook): initialize Vite app, frontmatter parser, content loader, and progress store"
```

---

### Task 4: Phase 3.1b — Author All 20 English Markdown Chapters & Content Integrity Tests

**Files:**
- Populate: All 20 `.md` files under `apps/playbook/content/00-roadmap/` through `06-cicd-and-interviews/`
- Test: `apps/playbook/src/lib/__tests__/content.test.ts`

**Interfaces:**
- Consumes: `ChapterFrontmatter`, `DiagramKey`, `getAllChapters()`, `getModules()`, `searchChapters()` from Task 3.
- Produces: 20 complete, executable English Markdown chapters adhering strictly to the 6-section Chapter Contract and `apps/task-tracker` technical contract.

- [ ] **Step 1: Write failing content-integrity test in `src/lib/__tests__/content.test.ts`**

Assert:
- `getAllChapters()` returns exactly `20` chapters with sequential unique `order` (`1..20`) and unique `id`s.
- `getModules()` returns exactly `7` modules (`00-roadmap` through `06-cicd-and-interviews`).
- Every chapter has non-empty `title`, `subtitle`, `tools` (length >= 1), `checklist` (length >= 3), `estimatedMinutes > 0`.
- Every chapter body contains all 6 contract sections (`## Why This Matters`, `## Tools & Core Concepts`, `## Step-by-Step Build Guide`, `## Verification Checkpoint`, `## Common Pitfalls`, `## Interview Deep-Dive`).
- Every `diagram` key referenced in frontmatter is a valid `DiagramKey`, and all 7 `DiagramKey`s are used across the curriculum.
- `searchChapters('presigned')` returns chapter `03-01` and `searchChapters('HttpOnly')` returns chapter `01-03`.

- [ ] **Step 2: Run test to verify failure**

Run: `cd apps/playbook && npm test`
Expected: FAIL because all 20 `.md` files are currently 0 bytes.

- [ ] **Step 3: Author Modules `00-roadmap` (3 chapters) and `01-local-backend` (4 chapters)**

Cover exact `apps/task-tracker` paths, commands, and annotated code:
- `00-01` (`system-topology` diagram): Local vs Cloud architecture, `*.katapat.dev` custom domain plan, free-tier limits.
- `00-02`: Toolchain install checks + free-tier account setup (Neon, Upstash, Cloudflare R2 + Supabase Storage S3 fallback note, Vercel, Render, GitHub).
- `00-03`: Monorepo layout, `.env.example` & 12-Factor App principles, Git workflow.
- `01-01`: Express + TS, `zod` fail-fast `env.ts` & request validation middleware, `helmet`, `express-rate-limit`, `pino`, `GET /api/health` checking DB + Redis.
- `01-02`: Prisma schema (`User`, `Task`, `Attachment`), `migrate dev` vs `migrate deploy`, `seed.ts`, connection pooling.
- `01-03`: `bcrypt`, JWT via **`HttpOnly` Cookie** (`SameSite=Lax`, `Secure` in prod, `Domain=.katapat.dev`), `register`/`login`/`logout`/`me`, plus deep-dive comparing `HttpOnly` Cookie vs `localStorage` + `Bearer`.
- `01-04`: Task CRUD routes/controllers/services (status filter + pagination), centralized error handler, Vitest + Supertest tests.

- [ ] **Step 4: Author Modules `02-local-frontend` (2 chapters) and `03-storage-and-caching` (2 chapters)**

- `02-01`: React + Vite + TS + Tailwind, `api.ts` with `credentials: 'include'` & `VITE_API_URL`, `AuthContext` calling `/api/auth/me`, protected routes.
- `02-02`: `TaskForm`, `TaskList`, `FileUploader` drag-and-drop progress UX, Render cold-start wake-up UX banner, Vitest component test.
- `03-01` (`presigned-upload` diagram): `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`, Presigned PUT/GET URLs, 5 MB & MIME validation (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`), attachment delete (DB + S3), MinIO local bucket & CORS setup.
- `03-02` (`cache-aside` diagram): Redis Cache-Aside (`tasks:{userId}:{queryHash}`, TTL `60s`), invalidation on write/delete, graceful degradation when Redis is down.

- [ ] **Step 5: Author Modules `04-containers-and-nginx` (3 chapters), `05-cloud-and-deployment` (3 chapters), and `06-cicd-and-interviews` (3 chapters)**

- `04-01` (`multi-stage-docker` diagram): Multi-stage Dockerfiles for Backend (Node slim + Prisma + non-root user) and Frontend (Vite build → Nginx alpine static), `.dockerignore`, layer caching.
- `04-02` (`nginx-proxy` diagram): `nginx.conf` (`/` → Frontend, `/api` → Backend), proxy & cookie headers, same-origin locally vs Managed Cloud Edge in production.
- `04-03` (`compose-network` diagram): 6-service `docker-compose.yml` (`nginx`, `frontend`, `backend`, `postgres`, `redis`, `minio`), bridge DNS, volumes, `HEALTHCHECK`, container debugging commands.
- `05-01`: Provisioning Neon (pooled `DATABASE_URL` + `DIRECT_URL`), Upstash (TLS Redis), Cloudflare R2 (bucket, token, CORS + Supabase Storage fallback) and switching strictly via `.env`.
- `05-02`: Deploying Backend Docker on Render Free Tier, `prisma migrate deploy` on boot/pre-deploy, `api.tasks.katapat.dev` custom domain + `COOKIE_DOMAIN=.katapat.dev`, `/api/health`, cold starts & 512MB RAM tips.
- `05-03`: Deploying Frontend on Vercel (`apps/task-tracker/frontend` root dir), `vercel.json` SPA rewrites, `tasks.katapat.dev` custom domain + `SameSite=Lax` cookie flow + optional Vercel `/api/*` rewrite fallback for `*.vercel.app` previews.
- `06-01` (`cicd-pipeline` diagram): `.github/workflows/ci.yml` for lint, `tsc --noEmit`, Vitest, Docker build check, caching strategies.
- `06-02`: End-to-end smoke test checklist, security audit checklist, and portfolio `README.md` template.
- `06-03`: Structured 60-second interview answer playbook across Docker, Nginx, Prisma/Neon, S3 Presigned URLs, Redis, `HttpOnly` Cookie/CORS, CI/CD, and Free-Tier trade-offs.

- [ ] **Step 6: Run content-integrity test to verify all 20 chapters pass**

Run: `cd apps/playbook && npm test`
Expected: PASS (all 20 chapters valid, all 7 diagrams referenced, all 6 sections present).

- [ ] **Step 7: Commit**

```bash
git add apps/playbook/content/ apps/playbook/src/lib/__tests__/content.test.ts
git commit -m "docs(playbook): author all 20 english build-playbook chapters"
```

---

### Task 5: Phase 3.1c — Playbook React UI, Renderers, Base SVG Diagrams, Root README & CI

**Files:**
- Populate: `apps/playbook/src/main.tsx`, `apps/playbook/src/App.tsx`, `apps/playbook/src/index.css`, all files under `apps/playbook/src/components/**`, all files under `apps/playbook/src/pages/*`, root `README.md`, `.github/workflows/ci.yml`
- Test: `apps/playbook/src/pages/__tests__/routing.test.tsx`

**Interfaces:**
- Consumes: `src/types/playbook.ts`, `src/lib/content.ts`, `src/lib/progress.ts`, `src/data/glossary.ts`.
- Produces: Functional end-to-end React web app serving `/`, `/chapter/:module/:slug`, `/glossary`, and 404 fallback; 7 SVG diagram components registered in `DiagramRegistry`; root `README.md`; green Playbook CI workflow.

- [ ] **Step 1: Write failing routing & interactive component test (`src/pages/__tests__/routing.test.tsx`)**

Assert using `MemoryRouter`:
- `/` renders roadmap title and all 7 module headings.
- `/chapter/00-roadmap/01-system-architecture` renders chapter title, `SystemTopologyDiagram`, and interactive checklist items.
- `/chapter/unknown/does-not-exist` renders an in-app Not Found message with a link back to `/` (Review Focus #3).
- `/glossary` renders tool/port/env/command reference entries.

- [ ] **Step 2: Run test to verify failure**

Run: `cd apps/playbook && npm test`
Expected: FAIL because UI components and pages are empty.

- [ ] **Step 3: Implement Markdown & Learning components**

- `CodeBlock.tsx`: Syntax highlighting (`highlight.js` languages: `bash`, `typescript`, `tsx`, `dockerfile`, `nginx`, `yaml`, `json`, `sql`, `prisma`/fallback), language/filename label, one-click Copy button with copied state, horizontal scroll strictly inside `<pre>`.
- `CalloutBlock.tsx`: Renders blockquotes starting with `[!TIP]`, `[!WARNING]`, `[!PITFALL]`, or `[!CHECKPOINT]` as styled callout cards.
- `MermaidDiagram.tsx`: Initializes Mermaid safely and renders fenced ```` ```mermaid ```` blocks inside an overflow-safe container.
- `MarkdownRenderer.tsx`: Renders GFM Markdown with `CodeBlock`, `CalloutBlock`, `MermaidDiagram`, responsive scroll-wrapped tables, and heading anchors matching `HeadingItem.id`. Also detects `## Interview Deep-Dive` Q&A items (`### Q: ...`) and renders them through collapsible `InterviewQA.tsx` cards.
- `ChecklistCard.tsx`, `SearchModal.tsx` (`Cmd/Ctrl + K`), `ProgressBar.tsx`.

- [ ] **Step 4: Implement all 7 custom SVG diagram components & `DiagramRegistry.tsx`**

Implement clean, semantic, responsive SVG diagrams (`viewBox` + `w-full h-auto` + caption slot):
`SystemTopologyDiagram`, `PresignedUploadDiagram`, `CacheAsideDiagram`, `MultiStageDockerDiagram`, `NginxProxyDiagram`, `ComposeNetworkDiagram`, `CiCdPipelineDiagram`, wired in `DiagramRegistry.tsx`.

- [ ] **Step 5: Implement Layout (`AppShell`, `SidebarNav`, `MobileDrawer`, `TableOfContents`), Pages (`HomePage`, `ChapterPage`, `GlossaryPage`), `App.tsx`, `main.tsx`, and `index.css`**

- Ensure `App.tsx` wires `/`, `/chapter/:module/:slug`, `/glossary`, and `*` Not Found fallback.
- Ensure `ChapterPage` updates `lastVisitedPath` in `localStorage` and shows Prev/Next navigation.

- [ ] **Step 6: Populate root `README.md` and `.github/workflows/ci.yml`**

- `README.md`: Monorepo overview, commands to run `apps/playbook`, and roadmap pointer for `apps/task-tracker`.
- `.github/workflows/ci.yml`: Runs `apps/playbook` `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` on push/PR (with commented Phase 4 `apps/task-tracker` jobs ready to enable once `task-tracker` is built).

- [ ] **Step 7: Verify tests, typecheck, production build, and `apps/task-tracker` untouched**

Run: `cd apps/playbook && npm run typecheck && npm test && npm run build`
Expected: All pass, `dist/` built cleanly.

Run: `find apps/task-tracker -type f -size +0c`
Expected: Empty output (0 bytes verified).

- [ ] **Step 8: Commit & Checkpoint 2 — Update `AGENTS.md` (Phase 3.1 Done) and confirm with user**

```bash
git add apps/playbook/ README.md .github/workflows/ci.yml AGENTS.md
git commit -m "feat(playbook): complete phase 3.1 functional playbook app, diagrams, and CI"
```

---

### Task 6: Phase 3.2 — Install `ui-ux-pro-max`, Redesign Mobile-First UI & Elevate Illustrations

**Files:**
- Modify: `apps/playbook/index.html`, `apps/playbook/src/index.css`, `apps/playbook/src/components/**`, `apps/playbook/src/pages/*`
- Temporary project-local skill (gitignored): `.agents/skills/ui-ux-pro-max/`

**Interfaces:**
- Consumes: Working Phase 3.1 Playbook app + all existing component props and routes.
- Produces: Visually cohesive, clean, mobile-first editorial technical handbook UI with Thai+Latin typography and richly illustrated diagrams.

- [ ] **Step 1: Install `ui-ux-pro-max` skill locally into `.agents/skills/ui-ux-pro-max/`**

Run: `npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max` (with network approval; ensure `SKILL.md` and supporting files reside under `.agents/skills/ui-ux-pro-max/` and remove any stray `.claude/` or `.cursor/` directories if generated).
Verify: `ls .agents/skills/ui-ux-pro-max/SKILL.md`
Expected: File exists.

- [ ] **Step 2: Read `.agents/skills/ui-ux-pro-max/SKILL.md` and apply its design intelligence workflow**

Follow the skill's guidelines to design a bespoke technical handbook system:
- Typography: Load `IBM Plex Sans Thai` + Latin display/sans pairing + `JetBrains Mono` in `index.html` and configure `src/index.css` with Thai-safe line-height (`1.75–1.85`) and clean reading measure (`65–75ch`).
- Visual system: Clean editorial light reading surface, high-contrast neutral ink hierarchy, purposeful technical accent palette, crisp dark/tinted code surfaces, refined borders & spacing rhythm.
- Mobile-first ergonomics: Sticky compact top header, smooth touch-friendly `MobileDrawer` (44×44px tap targets), zero page-level horizontal overflow.
- Upgrade all 7 SVG architectural diagrams (`src/components/diagrams/*.tsx`) with cohesive color tokens, clear directional arrows, subtle badges, legend keys, and responsive clarity.

- [ ] **Step 3: Visually verify in live browser at mobile (`390×844`) and desktop (`1440×900`)**

Start `npm run dev` in `apps/playbook`, inspect `HomePage`, `ChapterPage` (including multiple SVG diagrams, Mermaid charts, tables, code blocks, checklists, and Interview Q&A), `MobileDrawer`, `SearchModal`, and `GlossaryPage`.
Verify `document.documentElement.scrollWidth <= window.innerWidth` at `375px` and `390px` (Review Focus #4).

- [ ] **Step 4: Run verification suite**

Run: `cd apps/playbook && npm run typecheck && npm test && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit & Checkpoint 3 — Update `AGENTS.md` (Phase 3.2 Done) and confirm with user**

```bash
git add apps/playbook/ AGENTS.md
git commit -m "style(playbook): redesign mobile-first UI and SVG diagrams with ui-ux-pro-max"
```

---

### Task 7: Phase 3.3 — Remove `ui-ux-pro-max`, Install `impeccable`, Audit & Polish

**Files:**
- Remove: `.agents/skills/ui-ux-pro-max/`
- Temporary project-local skill (gitignored): `.agents/skills/impeccable/` (or installed `impeccable` skill set under `.agents/skills/`)
- Modify: `apps/playbook/src/**` (fixes from audit & polish)

**Interfaces:**
- Consumes: Phase 3.2 redesigned Playbook UI.
- Produces: Audited, polished, anti-pattern-free UI verified on mobile and desktop.

- [ ] **Step 1: Remove `ui-ux-pro-max` completely and verify zero remnants (Review Focus #5)**

Run: `rm -rf .agents/skills/ui-ux-pro-max .claude .cursor .windsurf`
Verify: `ls -la .agents/skills/ 2>/dev/null || true`
Expected: Zero `ui-ux-pro-max` files remain.

- [ ] **Step 2: Install `impeccable` skill locally into `.agents/skills/`**

Run: `npx skills add pbakaus/impeccable` (or `npx impeccable install` targeting project-local `.agents/skills/`).
Verify: `find .agents/skills -maxdepth 3 -name "SKILL.md"`
Expected: `impeccable` skill(s) discovered under `.agents/skills/` and zero `ui-ux-pro-max` present.

- [ ] **Step 3: Read `impeccable` skill instructions and execute full Audit & Polish loop**

Audit every view (`HomePage`, `ChapterPage`, `GlossaryPage`, `MobileDrawer`, `SearchModal`, `CodeBlock`, `CalloutBlock`, `ChecklistCard`, `InterviewQA`, and all 7 SVG diagrams) against `impeccable` principles:
- Eliminate any remaining AI UI clichés, weak visual hierarchy, inconsistent spacing, low-contrast muted text, cramped mobile padding, or awkward diagram typography.
- Fix all audit findings systematically until a re-audit reports zero issues.

- [ ] **Step 4: Re-verify in live browser (`375×812`, `768×1024`, `1440×900`) and run tests/build**

Run: `cd apps/playbook && npm run typecheck && npm test && npm run build`
Expected: Zero console errors, zero horizontal overflow, all tests & build PASS.

- [ ] **Step 5: Commit & Checkpoint 4 — Update `AGENTS.md` (Phase 3.3 Done) and confirm with user**

```bash
git add apps/playbook/ AGENTS.md
git commit -m "style(playbook): audit and polish UI with impeccable skill"
```

---

### Task 8: Phase 3.4 — In-Place Thai Localization & Comprehensive Final QA

**Files:**
- Modify: All 20 `.md` files under `apps/playbook/content/**`, `apps/playbook/src/data/glossary.ts`, UI labels in `apps/playbook/src/components/**` and `apps/playbook/src/pages/*`, `apps/playbook/index.html` (`lang="th"`), `apps/playbook/src/lib/__tests__/content.test.ts`, `AGENTS.md`

**Interfaces:**
- Consumes: Audited Phase 3.3 Playbook web app + 20 English chapters.
- Produces: Production-polished, Thai-localized Personal Build Playbook verified end-to-end against every requirement in Design Spec Section 2.

- [ ] **Step 1: Translate UI chrome, `glossary.ts`, and diagram captions in-place to natural Thai**

- Set `<html lang="th">` in `apps/playbook/index.html`.
- Translate navigation, buttons, search placeholders, progress indicators, empty/404 states, callout labels, and glossary descriptions into clear, natural Thai engineering prose (retaining English technical terms like *Reverse Proxy*, *Presigned URL*, *HttpOnly Cookie*, *Multi-stage Build*, *Cache-Aside*, *Cold Start*).
- Keep concise English technical labels inside SVG/Mermaid diagrams and add crisp Thai captions beneath every diagram.

- [ ] **Step 2: Translate all 20 Markdown chapters in-place to natural Thai**

- Translate `moduleTitle`, `title`, `subtitle`, `checklist[]`, and prose across all 20 files into natural, easy-to-read Thai.
- Preserve all CLI commands, file paths, env var names, code blocks, and standard technical terms in English.
- In `## Interview Deep-Dive` sections and `06-03-interview-playbook.md`, present each interview question with English technical keywords/question phrasing paired with clear Thai explanation & model answer.
- Update `src/lib/__tests__/content.test.ts` (and `src/pages/__tests__/routing.test.tsx` if UI labels changed) to match the finalized Thai 6-section headings and assert Thai prose presence (`[\u0E00-\u0E7F]`) across all 20 chapters while preserving all structural & completeness assertions.

- [ ] **Step 3: Execute Final Completeness & Quality Audit**

Verify every single item:
1. **Content completeness vs Design Spec Section 2:** Confirm all items are executable end-to-end (Auth `HttpOnly` Cookie + `*.katapat.dev` + Vercel rewrite fallback, Task CRUD + filter/pagination, Multi-attachment Presigned PUT/GET + 5 MB/MIME guardrails + MinIO/R2/Supabase fallback, Redis Cache-Aside + graceful fallback, Vitest + Supertest, Multi-stage non-root Dockerfiles, Nginx Reverse Proxy vs Cloud Edge, 6-service Docker Compose, Neon/Upstash/R2, Render `prisma migrate deploy` + cold starts, Vercel SPA deploy, GitHub Actions CI + Docker build, Interview Q&A). Fill any discovered gap immediately.
2. **Visual & Mobile QA in live browser (`375×812`, `768×1024`, `1440×900`):** Verify Thai typography/wrapping (zero clipped vowels/tone marks), all 7 SVG diagrams + Mermaid charts crisp, zero horizontal overflow, working search (both Thai and English tech terms), working `localStorage` checklists, zero console errors.
3. **Strict Phase 2/3 boundary check:**
   Run: `find apps/task-tracker -type f -size +0c`
   Expected: Empty output (0 bytes — ready for the user to build in Phase 4).
4. **Automated checks:**
   Run: `cd apps/playbook && npm run typecheck && npm test && npm run build`
   Expected: All pass with 0 errors.

- [ ] **Step 4: Update `AGENTS.md` (Phases 1–3 Completed; Ready for Phase 4 User Implementation) and commit**

```bash
git add apps/playbook/ AGENTS.md
git commit -m "feat(playbook): complete Thai localization and phase 3.4 final QA"
```
