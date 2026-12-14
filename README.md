# Infra-Learning Monorepo

A two-app monorepo built for mastering **Infrastructure, DevOps, and Cloud Deployment** on 100% free-tier services (with custom domain `*.katapat.dev`).

## Workspace Structure

- **`apps/playbook`** — Personal Build Playbook web app (React + Vite + TypeScript + Tailwind CSS) containing 7 modules / 20 step-by-step chapters, 7 SVG architecture diagrams, interactive `localStorage` checklists, glossary, and interview Q&A cards.
- **`apps/task-tracker`** — **Personal Task & File Tracker** full-stack portfolio app (React + Express + Prisma + Docker/Nginx + Neon + Upstash + Cloudflare R2 + Vercel + Render + GitHub Actions). Live at [tasks.katapat.dev](https://tasks.katapat.dev) — see [`apps/task-tracker/README.md`](apps/task-tracker/README.md).
- **`AGENTS.md`** — Project governance rules, phase tracker, design skill swap protocol, and technical contract.
- **`docs/superpowers/`** — Authoritative Design Spec and Implementation Plan.

## Run the Build Playbook Locally

```bash
cd apps/playbook
npm install
npm run dev
```

Run tests and production build verification:

```bash
cd apps/playbook
npm run typecheck
npm test
npm run build
```
