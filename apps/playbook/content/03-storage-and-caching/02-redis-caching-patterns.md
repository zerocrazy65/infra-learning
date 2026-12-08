---
id: "03-02"
module: "03-storage-and-caching"
moduleTitle: "Object Storage และ Redis Cache"
order: 11
title: "Redis Cache-Aside Pattern และ Graceful Degradation"
subtitle: "แคชรายการ Task ด้วย TTL 60 วิ, ล้างแคชเมื่อแก้ข้อมูล และไม่ให้แอปล่มเมื่อ Redis ล่ม"
estimatedMinutes: 30
difficulty: "intermediate"
tools: ["Redis", "ioredis", "Upstash", "Cache-Aside Pattern"]
diagram: "cache-aside"
checklist:
  - "รันคอนเทนเนอร์ Redis 7 ในเครื่องและเชื่อมต่อผ่าน src/config/redis.ts"
  - "ทำ Cache-Aside (TTL 60s) บน GET /api/tasks แยกตาม userId และ queryHash"
  - "ล้างแคชของผู้ใช้ทันทีเมื่อสร้าง แก้ไข ลบ Task หรืออัปเดตไฟล์แนบ"
  - "ลองปิดคอนเทนเนอร์ Redis แล้วทดสอบว่า GET /api/tasks ยังตอบ 200 OK จาก PostgreSQL ได้ปกติ"
---

## ทำไมเรื่องนี้ถึงสำคัญ

Caching เป็นวิธีที่ง่ายที่สุดในการลดเวลาตอบสนองฐานข้อมูลจาก ~40 ms (ผ่านเน็ตไป Neon) เหลือ <5 ms **แต่** ก็เป็นจุดที่ทำระบบพังง่ายมากหากเขียนไม่รอบคอบ สองข้อผิดพลาดที่ผู้สัมภาษณ์ชอบถามคือ:
1. **ข้อมูลเก่าค้าง (Stale Data)** เพราะลืมล้างแคชหลังมีการ `POST`/`PATCH`/`DELETE`
2. **Single Point of Failure** ที่พอ Redis ล่มแล้ว Express พังตามทั้งระบบ แทนที่จะ fallback กลับไปอ่าน PostgreSQL อย่างราบรื่น

## เครื่องมือและแนวคิดหลัก

- **Cache-Aside (Lazy Loading):**
  1. แอปเช็ก Redis ก่อน (`GET tasks:{userId}:{queryHash}`)
  2. **Cache Hit:** ส่ง JSON กลับทันที (แนบ header `X-Cache: HIT` ไว้ให้ตรวจได้ง่าย!)
  3. **Cache Miss:** ไปอ่าน PostgreSQL, เก็บลง Redis ด้วย `EX 60` (TTL 60 วินาที), แล้วส่งผลลัพธ์กลับ (`X-Cache: MISS`)
- **Write Invalidation:** ทุกครั้งที่ผู้ใช้สร้าง/แก้/ลบ Task หรือไฟล์แนบ ให้ลบคีย์ที่ขึ้นต้นด้วย `tasks:{userId}:*` ด้วยคำสั่ง `SCAN` (แบบไม่บล็อก Redis)
- **Graceful Degradation:** ครอบทุกคำสั่ง Redis ด้วย `try/catch` และตั้ง timeout สั้น (`maxRetriesPerRequest: 1`, `connectTimeout: 2000`) เพื่อให้แม้ Upstash หมดโควตารายวันหรือรีสตาร์ต แอปก็ยังใช้งานได้ 100%

## ขั้นตอนการลงมือสร้าง

### 1. รันคอนเทนเนอร์ Redis 7 ในเครื่อง

```bash
docker run -d --name task-tracker-redis -p 6379:6379 redis:7-alpine
```

### 2. สร้าง Resilient Redis Client (`src/config/redis.ts`)

```ts
import Redis from 'ioredis';
import { env } from './env.js';

let redis: Redis | null = null;

if (env.REDIS_URL) {
  redis = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    lazyConnect: true,
    // Upstash ใช้ rediss:// (TLS) ซึ่ง ioredis รองรับอัตโนมัติ
  });
  redis.on('error', () => {
    // ป้องกัน unhandled error crash; แต่ละฟังก์ชันจะ catch แล้ว fallback เอง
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

### 3. ผูก Cache-Aside เข้ากับ `task.controller.ts`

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

ใน `getTasks`:
1. สร้าง `key = taskCacheKey(req.user!.id, { status, page, limit })`
2. ตรวจ `const cached = await cacheGet(key)` ถ้าเจอให้ใส่ `res.setHeader('X-Cache', 'HIT')` แล้วส่งกลับทันที
3. ถ้าไม่เจอให้เรียก `listTasks(...)`, เก็บลงแคช `await cacheSet(key, data, 60)`, ใส่ `res.setHeader('X-Cache', 'MISS')` แล้วส่งกลับ

ใน `postTask`, `patchTask`, `removeTask` รวมถึงตอนเพิ่ม/ลบไฟล์แนบ:
- เรียก `await invalidateUserTaskCache(req.user!.id)` ทันทีหลังอัปเดตฐานข้อมูลสำเร็จ

## จุดตรวจสอบก่อนไปต่อ

ยิง `GET /api/tasks` ติดกัน 2 ครั้งแล้วเช็ก header `X-Cache`:

```bash
curl -i -b /tmp/cookies.txt http://localhost:4000/api/tasks | grep -i x-cache
curl -i -b /tmp/cookies.txt http://localhost:4000/api/tasks | grep -i x-cache
```

ผลลัพธ์ที่คาดหวัง:
- รอบแรก: `x-cache: MISS`
- รอบสอง (ภายใน 60 วิ): `x-cache: HIT`
- ทดลองสั่ง `docker stop task-tracker-redis` แล้วยิงซ้ำ → ยังต้องตอบ `200 OK` (`x-cache: MISS`) และ `/api/health` รายงาน `"redis":"degraded"` เสร็จแล้วค่อยเปิดกลับด้วย `docker start task-tracker-redis`

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **ห้ามใช้คำสั่ง `KEYS tasks:*` บน Production Redis:** คำสั่ง `KEYS` จะบล็อก single-threaded event loop ของ Redis ทั้งเซิร์ฟเวอร์ ให้ใช้ `SCAN` แบบแบ่งชุดเสมอ

> [!WARNING]
> **ลืมรวม Query Parameters ไว้ใน Cache Key:** ถ้าตั้งคีย์แค่ `tasks:{userId}` พอผู้ใช้กรอง `?status=DONE` ต่อจาก `?status=TODO` จะได้ข้อมูลผิดชุดทันที ต้องแฮช `{ status, page, limit }` รวมในคีย์เสมอ

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Explain the Cache-Aside pattern and how you handle cache invalidation. (อธิบาย Cache-Aside และวิธีล้างแคช)
"ใน Cache-Aside แอปจะอ่าน Redis ก่อน ถ้าพลาด (Miss) ค่อยไปอ่าน PostgreSQL แล้วเขียนเก็บลง Redis ด้วย TTL 60 วินาที เมื่อมีการสร้าง แก้ไข หรือลบข้อมูล เราจะล้างคีย์ `tasks:{userId}:*` ของผู้ใช้นั้นทันทีด้วย `SCAN` + `DEL` โดยมี TTL 60 วิเป็นตาข่ายนิรภัยกันข้อมูลค้างอีกชั้น"

### Q: Why build graceful degradation around Redis? (ทำไมต้องทำ Graceful Degradation ครอบ Redis)
"Cache มีหน้าที่เร่งความเร็วการอ่าน ไม่ใช่จุดตายของระบบ (Single Point of Failure) การตั้ง timeout สั้นและจับ error ทุกคำสั่ง Redis ทำให้แม้ Redis ล่มหรือชนโควตาฟรีของ Upstash แอปก็แค่ช้าลงเล็กน้อยแต่ยังทำงานได้ 100% บน PostgreSQL"
