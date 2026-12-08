---
id: "03-02"
module: "03-storage-and-caching"
moduleTitle: "Object Storage & Caching"
order: 11
title: "Redis Cache-Aside Pattern & Graceful Degradation"
subtitle: "Cache GET /api/tasks with 60s TTL, clean invalidation, and safe DB fallback"
estimatedMinutes: 30
difficulty: "intermediate"
tools: ["Redis", "ioredis", "Upstash", "Cache-Aside Pattern"]
diagram: "cache-aside"
checklist:
  - "Run local Redis 7 container and connect via src/config/redis.ts"
  - "Implement Cache-Aside read (60s TTL) on GET /api/tasks keyed per user and query"
  - "Invalidate user task cache keys on task create, update, delete, and attachment mutations"
  - "Stop the Redis container and verify GET /api/tasks still returns 200 OK from PostgreSQL"
---

## Why This Matters

Caching is one of the easiest ways to cut database latency from ~40 ms (over WAN to Neon) down to <5 ms—**and** one of the easiest ways to break an app if done poorly! The two mistakes interviewers watch for are:
1. **Stale data** because you forgot to invalidate the cache after a `POST`/`PATCH`/`DELETE`.
2. **Single point of failure** where Redis going down crashes your entire Express API instead of falling back gracefully to PostgreSQL.

## Tools & Core Concepts

- **Cache-Aside (Lazy Loading):**
  1. App checks Redis (`GET tasks:{userId}:{queryHash}`).
  2. **Cache Hit:** Return parsed JSON immediately (add response header `X-Cache: HIT` so you can verify it!).
  3. **Cache Miss:** Query PostgreSQL, store JSON in Redis with `EX 60` (60-second TTL), return data (`X-Cache: MISS`).
- **Write Invalidation:** Whenever the user creates/edits/deletes a task or attachment, delete all keys matching `tasks:{userId}:*` using non-blocking `SCAN` (or a per-user version counter!).
- **Graceful Degradation:** Wrap every Redis call in `try/catch` with a short connect timeout (`maxRetriesPerRequest: 1`, `connectTimeout: 2000`) so if Upstash hits its daily free-tier command cap or restarts, requests fall back to PostgreSQL seamlessly.

## Step-by-Step Build Guide

### 1. Run Local Redis 7 Container

```bash
docker run -d --name task-tracker-redis -p 6379:6379 redis:7-alpine
```

### 2. Resilient Redis Client (`src/config/redis.ts`)

```ts
import Redis from 'ioredis';
import { env } from './env.js';

let redis: Redis | null = null;

if (env.REDIS_URL) {
  redis = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    lazyConnect: true,
    // Upstash uses rediss:// (TLS) automatically with ioredis
  });
  redis.on('error', () => {
    // Prevent unhandled error crashes; individual ops catch and fall back
  });
}

export async function pingRedis(): Promise<boolean> {
  if (!redis) return false;
  try {
    const pong = await redis.ping();
    return pong === 'PONG';
  } catch {
    return false;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (!redis) return null;
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 60) {
  if (!redis) return;
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // Graceful fallback
  }
}

export async function invalidateUserTaskCache(userId: string) {
  if (!redis) return;
  try {
    const pattern = `tasks:${userId}:*`;
    let cursor = '0';
    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== '0');
  } catch {
    // Graceful fallback
  }
}
```

### 3. Integrate Cache-Aside into `task.controller.ts`

```ts
import crypto from 'node:crypto';
import { cacheGet, cacheSet, invalidateUserTaskCache } from '../config/redis.js';

function taskCacheKey(userId: string, query: { status?: string; page: number; limit: number }) {
  const hash = crypto
    .createHash('sha1')
    .update(JSON.stringify(query))
    .digest('hex')
    .slice(0, 12);
  return `tasks:${userId}:${hash}`;
}
```

In `getTasks`:
1. Compute `key = taskCacheKey(req.user!.id, { status, page, limit })`.
2. Check `const cached = await cacheGet(key)`. If found, set `res.setHeader('X-Cache', 'HIT')` and return `res.json(cached)`.
3. Otherwise query `listTasks(...)`, call `await cacheSet(key, data, 60)`, set `res.setHeader('X-Cache', 'MISS')`, and return `res.json(data)`.

In `postTask`, `patchTask`, `removeTask`, and attachment add/delete controllers:
- Call `await invalidateUserTaskCache(req.user!.id)` immediately after the database mutation succeeds.

## Verification Checkpoint

Run two back-to-back `GET /api/tasks` requests with your saved cookie jar and inspect `X-Cache`:

```bash
curl -i -b /tmp/cookies.txt http://localhost:4000/api/tasks | grep -i x-cache
curl -i -b /tmp/cookies.txt http://localhost:4000/api/tasks | grep -i x-cache
```

Expected:
- First request: `x-cache: MISS`
- Second request (within 60s): `x-cache: HIT`
- Now run `docker stop task-tracker-redis` and curl again → still returns `200 OK` with `x-cache: MISS`, and `/api/health` reports `"redis":"degraded"`. Restart with `docker start task-tracker-redis`.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Using `KEYS tasks:*` in production Redis:** `KEYS` blocks the single-threaded Redis event loop across the entire keyspace. Always use incremental `SCAN` (or a per-user cache version key) for pattern invalidation.

> [!WARNING]
> **Forgetting query parameters in the cache key:** If you key only by `tasks:{userId}`, requesting `?status=DONE` after `?status=TODO` returns the wrong filtered list! Always hash `{ status, page, limit }` into the key.

## Interview Deep-Dive

### Q: Explain the Cache-Aside pattern and how you handle cache invalidation.
"In Cache-Aside, the application reads Redis first; on a miss, it queries PostgreSQL, populates Redis with a 60-second TTL, and returns the result. On any write (`POST`/`PATCH`/`DELETE` task or attachment mutation), we actively invalidate that user's `tasks:{userId}:*` keys via `SCAN` + `DEL`. The 60-second TTL acts as a safety net so even if an invalidation fails, stale data expires quickly."

### Q: Why did you build graceful degradation around Redis?
"A cache should accelerate reads, never become a single point of failure. By configuring short timeouts and catching Redis errors around `get`/`set`/`scan`, a Redis outage or Upstash free-tier rate limit degrades latency slightly while keeping 100% availability backed by PostgreSQL."
