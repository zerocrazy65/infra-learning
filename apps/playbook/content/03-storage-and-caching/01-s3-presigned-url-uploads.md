---
id: "03-01"
module: "03-storage-and-caching"
moduleTitle: "Object Storage และ Redis Cache"
order: 10
title: "อัปโหลดไฟล์ด้วย S3 Presigned URL (MinIO & Cloudflare R2)"
subtitle: "Private Bucket, การเซ็น PUT/GET URL ตรงจากเบราว์เซอร์ และตัวกรอง MIME/ขนาด 5 MB"
estimatedMinutes: 40
difficulty: "intermediate"
tools: ["@aws-sdk/client-s3", "@aws-sdk/s3-request-presigner", "MinIO", "Cloudflare R2"]
diagram: "presigned-upload"
checklist:
  - "รันคอนเทนเนอร์ MinIO ในเครื่องและสร้าง Private Bucket ชื่อ task-attachments"
  - "ตั้งค่า S3 Client สองตัวใน src/config/s3.ts (s3Internal และ s3Signer)"
  - "สร้างครบ 4 เส้นทาง: presign PUT, บันทึก attachment, presign GET download และลบ attachment"
  - "ทดสอบอัปโหลด ดาวน์โหลดแบบ Private และลบไฟล์ให้หายทั้งจาก PostgreSQL และ MinIO"
---

## ทำไมเรื่องนี้ถึงสำคัญ

ห้ามเก็บไฟล์อัปโหลดของผู้ใช้ไว้ในดิสก์ของ Docker Container (`/uploads`) เด็ดขาด เพราะ Container เป็นแบบ **Ephemeral** — ดีพลอยบน Render รอบหน้าไฟล์หายเกลี้ยง! และไม่ควรรับไฟล์ผ่าน Express (`multer` ใน RAM) บน Render Free Tier ที่มี RAM แค่ 512 MB เพราะอัปโหลดพร้อมกันไม่กี่ไฟล์ก็อาจทำเซิร์ฟเวอร์ OOM ล่มได้

ทางออกแบบ Production จึงใช้ **S3-Compatible Object Storage** คู่กับ **Presigned URLs**: ให้ Express ตรวจสิทธิ์และเซ็น URL ชั่วคราว (อายุ 5 นาที) แล้วให้เบราว์เซอร์ส่งไฟล์ **ตรง** เข้า MinIO (ในเครื่อง) หรือ Cloudflare R2 (บนคลาวด์)

## เครื่องมือและแนวคิดหลัก

- **S3-Compatible Protocol:** ใช้ SDK ชุดเดียว (`@aws-sdk/client-s3`) คุยได้ทั้ง AWS S3, **MinIO** (Docker ในเครื่อง), **Cloudflare R2** (Production) และ **Supabase Storage** (ทางเลือกไม่ผูกบัตร)
- **Presigned PUT URL:** มอบสิทธิ์ชั่วคราวให้เบราว์เซอร์อัปโหลดได้เฉพาะ 1 `objectKey` และ 1 `Content-Type` โดยไม่ต้องเปิดเผย `S3_SECRET_ACCESS_KEY`
- **Presigned GET URL:** เก็บ Bucket เป็น **Private 100%** เมื่อผู้ใช้กดดาวน์โหลด Express จะตรวจสิทธิ์เจ้าของงานก่อนแล้วออกลิงก์ดาวน์โหลดชั่วคราวอายุ 60 วินาที
- **`S3_ENDPOINT` กับ `S3_PUBLIC_ENDPOINT`:** คำสั่งภายในระหว่าง Backend → MinIO (เช่น `DeleteObject`) ใช้ `http://minio:9000` แต่การเซ็น URL ให้เบราว์เซอร์ต้องใช้ `http://localhost:9000` เพราะลายเซ็น AWS SigV4 คำนวณรวมชื่อ `Host` ด้วย!

```mermaid
sequenceDiagram
  participant Browser
  participant API as Express API
  participant DB as PostgreSQL
  participant S3 as MinIO / Cloudflare R2

  Browser->>API: 1. POST /api/uploads/presign (fileName, mimeType, sizeBytes)
  API->>API: Validate Auth + Task ownership + MIME + <= 5MB
  API-->>Browser: 2. Return { uploadUrl (5m TTL), objectKey }
  Browser->>S3: 3. PUT uploadUrl (raw image/PDF binary)
  S3-->>Browser: 4. 200 OK
  Browser->>API: 5. POST /api/tasks/:id/attachments (metadata + objectKey)
  API->>DB: 6. INSERT Attachment row
  API-->>Browser: 7. 201 Created
```

## ขั้นตอนการลงมือสร้าง

### 1. รันคอนเทนเนอร์ MinIO ในเครื่อง

```bash
docker run -d \
  --name task-tracker-minio \
  -p 9000:9000 -p 9001:9001 \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=minioadmin123 \
  cgr.dev/chainguard/minio:latest server /data --console-address ":9001"
```

> [!NOTE]
> MinIO ถอด official image `minio/minio` ออกจาก Docker Hub แล้ว จึงใช้ `cgr.dev/chainguard/minio:latest` (public ฟรี รองรับทั้ง `arm64` / `amd64`) หรือ community mirror `pgsty/minio:latest` แทนได้ทันทีโดยใช้พอร์ตและ env เดิมทั้งหมด

เปิด `http://localhost:9001` (`minioadmin` / `minioadmin123`) แล้วสร้าง **Private Bucket** ชื่อ `task-attachments`

### 2. ตั้งค่า Dual S3 Clients (`src/config/s3.ts`)

```ts
import { S3Client } from '@aws-sdk/client-s3';
import { env } from './env.js';

const sharedConfig = {
  region: env.S3_REGION,
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  },
};

// ใช้สำหรับคำสั่ง Server-to-Storage (เช่น DeleteObject)
export const s3Internal = new S3Client({
  ...sharedConfig,
  endpoint: env.S3_ENDPOINT,
});

// ใช้สำหรับเซ็น Presigned URL ที่เบราว์เซอร์จะยิงตรงไป
export const s3Signer = new S3Client({
  ...sharedConfig,
  endpoint: env.S3_PUBLIC_ENDPOINT ?? env.S3_ENDPOINT,
});
```

### 3. สร้าง Storage Service (`src/services/storage.service.ts`)

```ts
import crypto from 'node:crypto';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env.js';
import { s3Internal, s3Signer } from '../config/s3.js';
import { HttpError } from '../middleware/error.middleware.js';

export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function createPresignedUpload(input: {
  userId: string;
  taskId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}) {
  if (!ALLOWED_MIME_TYPES.has(input.mimeType)) {
    throw new HttpError(400, 'Unsupported file type (JPEG, PNG, WebP, PDF only)');
  }
  if (input.sizeBytes <= 0 || input.sizeBytes > MAX_FILE_SIZE_BYTES) {
    throw new HttpError(400, 'File size must be between 1 byte and 5 MB');
  }

  const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectKey = `users/${input.userId}/tasks/${input.taskId}/${crypto.randomUUID()}-${safeName}`;

  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: objectKey,
    ContentType: input.mimeType,
    ContentLength: input.sizeBytes,
  });

  const uploadUrl = await getSignedUrl(s3Signer, command, { expiresIn: 300 });
  return { uploadUrl, objectKey };
}

export async function createPresignedDownload(objectKey: string, fileName: string) {
  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: objectKey,
    ResponseContentDisposition: `inline; filename="${fileName.replace(/"/g, '')}"`,
  });
  return getSignedUrl(s3Signer, command, { expiresIn: 60 });
}

export async function deleteStoredObject(objectKey: string) {
  await s3Internal.send(
    new DeleteObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: objectKey,
    })
  );
}
```

### 4. เชื่อม 4 เส้นทาง Upload & Attachment (`src/controllers/upload.controller.ts` & `src/routes/upload.routes.ts`)

สร้าง 4 เส้นทางที่ตรวจสิทธิ์เจ้าของงานทุกเส้นหลัง `requireAuth`:
- `POST /api/uploads/presign` — ตรวจว่า Task เป็นของ `req.user.id` แล้วเรียก `createPresignedUpload()` ส่งกลับ `{ uploadUrl, objectKey }`
- `POST /api/tasks/:id/attachments` — ตรวจว่า `objectKey` ขึ้นต้นด้วย `users/${req.user.id}/tasks/${taskId}/` แล้วบันทึกแถว `Attachment` ลง Prisma
- `GET /api/attachments/:id/download` — ตรวจ `attachment.task.userId === req.user.id` แล้วส่ง `{ downloadUrl }` (Presigned GET อายุ 60 วิ)
- `DELETE /api/attachments/:id` — ตรวจสิทธิ์ ลบไฟล์ออกจาก S3 (`deleteStoredObject`) และลบแถวใน Prisma

#### 4.1 สร้าง Controller (`src/controllers/upload.controller.ts`)

```ts
import type { Response } from 'express';
import { prisma } from '../config/prisma.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { HttpError } from '../middleware/error.middleware.js';
import {
  createPresignedDownload,
  createPresignedUpload,
  deleteStoredObject,
} from '../services/storage.service.js';

export async function presignUpload(req: AuthenticatedRequest, res: Response) {
  const { taskId, fileName, mimeType, sizeBytes } = req.body;

  const task = await prisma.task.findFirst({
    where: { id: taskId, userId: req.user!.id },
    select: { id: true },
  });
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  const data = await createPresignedUpload({
    userId: req.user!.id,
    taskId,
    fileName,
    mimeType,
    sizeBytes,
  });

  res.status(200).json(data);
}

export async function createAttachment(
  req: AuthenticatedRequest,
  res: Response
) {
  const taskId = req.params.id as string;
  const { fileName, mimeType, sizeBytes, objectKey } = req.body;

  const task = await prisma.task.findFirst({
    where: { id: taskId, userId: req.user!.id },
    select: { id: true },
  });
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  const expectedPrefix = `users/${req.user!.id}/tasks/${taskId}/`;
  if (!objectKey.startsWith(expectedPrefix)) {
    throw new HttpError(400, 'Invalid object key prefix');
  }

  const attachment = await prisma.attachment.create({
    data: { taskId, fileName, mimeType, sizeBytes, objectKey },
  });

  res.status(201).json({ attachment });
}

export async function getAttachmentDownloadUrl(
  req: AuthenticatedRequest,
  res: Response
) {
  const attachmentId = req.params.id as string;
  const attachment = await prisma.attachment.findUnique({
    where: { id: attachmentId },
    include: { task: { select: { userId: true } } },
  });

  if (!attachment || attachment.task.userId !== req.user!.id) {
    throw new HttpError(404, 'Attachment not found');
  }

  const downloadUrl = await createPresignedDownload(
    attachment.objectKey,
    attachment.fileName
  );

  res.status(200).json({ downloadUrl });
}

export async function deleteAttachment(
  req: AuthenticatedRequest,
  res: Response
) {
  const attachmentId = req.params.id as string;
  const attachment = await prisma.attachment.findUnique({
    where: { id: attachmentId },
    include: { task: { select: { userId: true } } },
  });

  if (!attachment || attachment.task.userId !== req.user!.id) {
    throw new HttpError(404, 'Attachment not found');
  }

  await deleteStoredObject(attachment.objectKey);
  await prisma.attachment.delete({ where: { id: attachmentId } });

  res.status(204).send();
}
```

#### 4.2 สร้าง Router (`src/routes/upload.routes.ts`) และเชื่อมใน `src/app.ts`

```ts
import { Router } from 'express';
import { z } from 'zod';
import {
  createAttachment,
  deleteAttachment,
  getAttachmentDownloadUrl,
  presignUpload,
} from '../controllers/upload.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { MAX_FILE_SIZE_BYTES } from '../services/storage.service.js';

const presignSchema = z.object({
  taskId: z.string().min(1),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
});

const createAttachmentSchema = z.object({
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
  objectKey: z.string().min(1),
});

export const uploadRouter = Router();

uploadRouter.post(
  '/uploads/presign',
  requireAuth,
  validateBody(presignSchema),
  presignUpload
);
uploadRouter.post(
  '/tasks/:id/attachments',
  requireAuth,
  validateBody(createAttachmentSchema),
  createAttachment
);
uploadRouter.get(
  '/attachments/:id/download',
  requireAuth,
  getAttachmentDownloadUrl
);
uploadRouter.delete('/attachments/:id', requireAuth, deleteAttachment);
```

จากนั้น mount `uploadRouter` ใน `src/app.ts` (ก่อน `app.use(errorMiddleware)`):

```ts
import { uploadRouter } from './routes/upload.routes.js';
// ...
app.use('/api', uploadRouter);
```

#### 4.3 ลบไฟล์ใน S3 อัตโนมัติเมื่อลบ Task (`src/services/task.service.ts`)

อัปเดต `deleteTask()` ใน `src/services/task.service.ts` ให้ลบไฟล์ทั้งหมดของ Task ออกจาก S3/R2 ก่อนลบแถวในฐานข้อมูล:

```ts
import { deleteStoredObject } from './storage.service.js';

export async function deleteTask(userId: string, taskId: string) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, userId },
    include: { attachments: true },
  });
  if (!existing) throw new HttpError(404, 'Task not found');

  await Promise.allSettled(
    existing.attachments.map((a) => deleteStoredObject(a.objectKey))
  );

  await prisma.task.delete({ where: { id: taskId } });
  return existing;
}
```

#### 4.4 เชื่อมปุ่มดาวน์โหลดและลบไฟล์แนบใน Frontend (`apps/task-tracker/frontend/src/pages/DashboardPage.tsx`)

แทนที่ `TODO (Module 03 — Chapter 03-01)` ทั้ง 2 ฟังก์ชันใน `DashboardPage.tsx` ให้เรียก Backend จริง:

```tsx
async function handleDownloadAttachment(attachment: Attachment) {
  try {
    const { downloadUrl } = await apiFetch<{ downloadUrl: string }>(
      `/api/attachments/${attachment.id}/download`
    );
    window.open(downloadUrl, '_blank', 'noopener,noreferrer');
  } catch (err) {
    setError(
      err instanceof Error ? err.message : 'Failed to generate download link.'
    );
  }
}

async function handleDeleteAttachment(attachmentId: string, taskId: string) {
  try {
    await apiFetch(`/api/attachments/${attachmentId}`, { method: 'DELETE' });
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              attachments: t.attachments.filter((a) => a.id !== attachmentId),
            }
          : t
      )
    );
  } catch (err) {
    setError(
      err instanceof Error ? err.message : 'Failed to delete attachment.'
    );
  }
}
```

## จุดตรวจสอบก่อนไปต่อ

1. อัปโหลดไฟล์ PNG/PDF จากหน้า Task Dashboard
2. เปิด MinIO Console (`http://localhost:9001`) ยืนยันว่าไฟล์โผล่ใต้ `task-attachments/users/...`
3. กดดาวน์โหลดเพื่อยืนยันว่า Presigned GET URL เปิดดูไฟล์ได้
4. กดลบไฟล์แนบ แล้วยืนยันว่าหายทั้งใน PostgreSQL และ MinIO

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **เซ็นด้วย `http://minio:9000` แล้วเอาข้อความไป replace เป็น `localhost:9000`:** จะพังด้วย `403 SignatureDoesNotMatch` เสมอเพราะ AWS Signature V4 นำ `Host` header ไปคำนวณแฮชด้วย ต้องใช้ `s3Signer` ที่ตั้ง `S3_PUBLIC_ENDPOINT` แยกต่างหากเสมอ

> [!WARNING]
> **ลืมตั้ง `S3_FORCE_PATH_STYLE=true` กับ MinIO:** หากไม่เปิด Path-Style URL ตัว AWS SDK จะยิงไปที่ `http://task-attachments.localhost:9000/...` ซึ่งมัก resolve DNS ไม่เจอในเครื่อง

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why use S3 Presigned URLs instead of uploading files through Express? (ทำไมใช้ Presigned URL แทนการอัปโหลดผ่าน Express)
"การส่งไฟล์ผ่าน Express จะกินทั้ง RAM, Bandwidth และ Event Loop ของเซิร์ฟเวอร์ ซึ่งเสี่ยงทำให้ Render Free Tier (512 MB RAM) ล่มง่าย เมื่อใช้ Presigned PUT URL ตัว Express จะรับผิดชอบแค่ตรวจสิทธิ์และเซ็น URL (JSON ไม่กี่ KB) แล้วปล่อยให้เบราว์เซอร์ส่งไฟล์ขนาดใหญ่ตรงเข้า S3/R2 Edge โดยตรง"

### Q: Why keep the bucket private and issue Presigned GET URLs instead of public URLs? (ทำไมต้องตั้ง Bucket เป็น Private แล้วใช้ Presigned GET แทนลิงก์ Public)
"ไฟล์แนบใน Task อาจเป็นเอกสารส่วนตัวหรือใบเสร็จ หากเปิด Public ใครที่ได้ลิงก์ไปจะเปิดดูได้ตลอดกาล แต่การใช้ Private Bucket คู่กับ Presigned GET อายุ 60 วินาทีทำให้ทุกการเข้าถึงต้องผ่านการตรวจสิทธิ์ที่ Backend ก่อนและลิงก์จะหมดอายุเองอัตโนมัติ"
