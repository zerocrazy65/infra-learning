---
id: "06-01"
module: "06-cicd-and-interviews"
moduleTitle: "CI/CD & Interview Prep"
order: 18
title: "GitHub Actions CI Pipeline (Test, Typecheck & Docker Build)"
subtitle: "Automate backend/frontend Vitest suites, tsc --noEmit, and Docker build verification on every PR"
estimatedMinutes: 30
difficulty: "intermediate"
tools: ["GitHub Actions", "YAML", "Vitest", "TypeScript", "Docker Buildx"]
diagram: "cicd-pipeline"
checklist:
  - "Inspect the existing .github/workflows/ci.yml playbook pipeline"
  - "Enable backend and frontend CI jobs (typecheck, Vitest tests, production build)"
  - "Add Docker build verification job for both backend and frontend Dockerfiles"
  - "Push a branch/PR and confirm every GitHub Actions check turns green"
---

## Why This Matters

Continuous Integration (CI) turns "it worked on my laptop" into objective, repeatable proof on every commit and pull request. Adding a **Docker build verification job** on top of TypeScript typechecking and Vitest ensures you never push a broken `Dockerfile` or missing Prisma generation step that fails 5 minutes later on Render.

## Tools & Core Concepts

- **Workflow Triggers (`push` & `pull_request`):** Automatically runs checks on every PR and `main` commit before Vercel and Render deploy.
- **Job Parallelism:** `playbook`, `task-tracker-backend`, `task-tracker-frontend`, and `docker-build` run simultaneously in separate clean Ubuntu runners, cutting total CI time to ~60–90 seconds.
- **Dependency & Layer Caching:** `actions/setup-node` with `cache: 'npm'` speeds up `npm ci`; `docker/build-push-action` with `cache-from: type=gha` caches Docker layers across CI runs.
- **Continuous Deployment Integration:** Once CI passes and code merges to `main`, Vercel and Render automatically build and deploy the new commit (Git-triggered CD).

## Step-by-Step Build Guide

### 1. Review the Complete `.github/workflows/ci.yml` for Phase 4

During Phase 3, `.github/workflows/ci.yml` runs checks for `apps/playbook`. Once you implement `apps/task-tracker` in Phase 4, uncomment and activate the `backend`, `frontend`, and `docker-build` jobs:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  playbook:
    name: Playbook (Typecheck, Test, Build)
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: apps/playbook
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: apps/playbook/package-lock.json
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build

  task-tracker-backend:
    name: Task Tracker Backend (Typecheck & Vitest)
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: apps/task-tracker/backend
    env:
      NODE_ENV: test
      DATABASE_URL: postgresql://postgres:postgres@localhost:5432/task_tracker
      DIRECT_URL: postgresql://postgres:postgres@localhost:5432/task_tracker
      JWT_SECRET: ci-test-secret-key-at-least-32-characters-long
      S3_ENDPOINT: http://localhost:9000
      S3_BUCKET: task-attachments
      S3_ACCESS_KEY_ID: test
      S3_SECRET_ACCESS_KEY: test
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: apps/task-tracker/backend/package-lock.json
      - run: npm ci
      - run: npx prisma generate
      - run: npm run typecheck
      - run: npm test
      - run: npm run build

  task-tracker-frontend:
    name: Task Tracker Frontend (Typecheck, Vitest, Build)
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: apps/task-tracker/frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: apps/task-tracker/frontend/package-lock.json
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build

  docker-build:
    name: Verify Dockerfiles Build
    runs-on: ubuntu-latest
    needs: [task-tracker-backend, task-tracker-frontend]
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/build-push-action@v6
        with:
          context: apps/task-tracker/backend
          push: false
          cache-from: type=gha
          cache-to: type=gha,mode=max
      - uses: docker/build-push-action@v6
        with:
          context: apps/task-tracker/frontend
          push: false
          build-args: VITE_API_URL=https://api.tasks.katapat.dev
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

### 2. Enable Branch Protection (Optional Best Practice)

In GitHub → **Settings → Branches → Branch protection rules (`main`)**, require status checks (`task-tracker-backend`, `task-tracker-frontend`, `docker-build`) to pass before merging PRs.

## Verification Checkpoint

Push a commit or open a PR and inspect the **Actions** tab on GitHub:
- All 4 jobs show green checkmarks.
- `docker-build` runs `push: false` cleanly, proving both multi-stage Dockerfiles compile on `linux/amd64`.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **`prisma generate` missing before `tsc --noEmit` in CI:** Fresh GitHub Actions runners do not have the generated `@prisma/client` types inside `node_modules/.prisma`. Always run `npx prisma generate` before `npm run typecheck` and `npm test`.

> [!TIP]
> **Why `npm ci` instead of `npm install` in CI?** `npm ci` strictly installs the exact pinned versions from `package-lock.json`, fails if `package.json` and `package-lock.json` are out of sync, and runs faster in clean containers.

## Interview Deep-Dive

### Q: Why include a Docker build step in GitHub Actions even if you aren't pushing the image to Docker Hub?
"Unit tests and `tsc` run on the GitHub Actions Ubuntu host, which might differ from the Alpine container runtime. Running `docker build` (`push: false`) on every PR catches broken `COPY` paths, missing Alpine libraries like `openssl`, or `.dockerignore` mistakes **before** merging to `main` and breaking Render's deployment."

### Q: Why do we use `npm ci` instead of `npm install` in Dockerfiles and CI workflows?
"`npm ci` performs a clean, deterministic install directly from `package-lock.json` without mutating the lockfile. That guarantees every developer, CI runner, and Render Docker build installs the exact same dependency tree."
