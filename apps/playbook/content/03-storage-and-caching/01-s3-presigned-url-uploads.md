---
id: "03-01"
module: "03-storage-and-caching"
moduleTitle: "Object Storage & Caching"
order: 10
title: "S3 Presigned URL File Uploads (MinIO & Cloudflare R2)"
subtitle: "Private buckets, direct-to-storage PUT/GET signing, and MIME/size guardrails"
estimatedMinutes: 40
difficulty: "intermediate"
tools: ["@aws-sdk/client-s3", "@aws-sdk/s3-request-presigner", "MinIO", "Cloudflare R2"]
diagram: "presigned-upload"
checklist:
  - "Run local MinIO container and create the private task-attachments bucket"
  - "Configure S3 client in src/config/s3.ts supporting both internal and public endpoints"
  - "Implement POST /api/uploads/presign, POST /api/tasks/:id/attachments, GET /api/attachments/:id/download, and DELETE /api/attachments/:id"
  - "Verify end-to-end file upload, private presigned download, and deletion clean up both DB and MinIO"
---

## Why This Matters

Never store uploaded user files inside a Docker container's local disk (`/uploads`)—containers are **ephemeral**, so the next Render deployment wipes every file! And never proxy large file uploads through Express (`multer` in memory) on a 512 MB free-tier container—ten concurrent 5 MB uploads can OOM-crash the server.

Instead, production systems use **S3-compatible Object Storage** with **Presigned URLs**: Express verifies auth and constraints, cryptographically signs a short-lived upload URL (valid for 5 minutes), and lets the browser stream bytes **directly** to MinIO (locally) or Cloudflare R2 (in production).

## Tools & Core Concepts

- **S3-Compatible Protocol:** One SDK (`@aws-sdk/client-s3`) works identically with AWS S3, **MinIO** (local Docker), **Cloudflare R2** (production), and **Supabase Storage** (no-card fallback).
- **Presigned PUT URL:** Grants one browser temporary permission to `PUT` one exact `objectKey` with one exact `Content-Type` without ever exposing your `S3_SECRET_ACCESS_KEY`.
- **Presigned GET URL:** Keeps the bucket **100% private**. When a user clicks "Download", Express verifies task ownership and returns a temporary 60-second signed download link.
- **`S3_ENDPOINT` vs `S3_PUBLIC_ENDPOINT`:** Internal backend-to-MinIO deletes use `S3_ENDPOINT` (`http://minio:9000` inside Docker), while signing URLs for the browser uses `S3_PUBLIC_ENDPOINT` (`http://localhost:9000`) because the host signature includes the hostname!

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

## Step-by-Step Build Guide

### 1. Run Local MinIO Container (for Module 03 Dev)

```bash
docker run -d \
  --name task-tracker-minio \
  -p 9000:9000 -p 9001:9001 \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=minioadmin123 \
  minio/minio server /data --console-address ":9001"
```

Open `http://localhost:9001` (`minioadmin` / `minioadmin123`) and create a **private** bucket named `task-attachments`.

### 2. Configure Dual S3 Clients (`src/config/s3.ts`)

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

// Used by backend for server-to-storage operations (e.g., DeleteObject)
export const s3Internal = new S3Client({
  ...sharedConfig,
  endpoint: env.S3_ENDPOINT,
});

// Used solely to sign URLs that the browser will directly request
export const s3Signer = new S3Client({
  ...sharedConfig,
  endpoint: env.S3_PUBLIC_ENDPOINT ?? env.S3_ENDPOINT,
});
```

### 3. Implement Storage Service (`src/services/storage.service.ts`)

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

### 4. Wire Upload & Attachment Endpoints (`src/routes/upload.routes.ts` & `src/controllers/upload.controller.ts`)

Expose four owner-checked routes behind `requireAuth`:
- `POST /api/uploads/presign` — verifies the task belongs to `req.user.id`, calls `createPresignedUpload()`, returns `{ uploadUrl, objectKey }`.
- `POST /api/tasks/:id/attachments` — verifies task ownership and that `objectKey.startsWith(\`users/\${req.user.id}/tasks/\${taskId}/\`)`, then inserts the `Attachment` row in Prisma.
- `GET /api/attachments/:id/download` — verifies `attachment.task.userId === req.user.id`, returns `{ downloadUrl }` (60s Presigned GET).
- `DELETE /api/attachments/:id` — verifies ownership, deletes the object from S3 (`deleteStoredObject`), and deletes the `Attachment` row from Prisma.

Also update `deleteTask()` in `src/services/task.service.ts` to call `Promise.allSettled(existing.attachments.map((a) => deleteStoredObject(a.objectKey)))` before deleting the task!

## Verification Checkpoint

1. Upload a PNG/PDF from the Task Dashboard UI.
2. Verify the object appears inside MinIO Console (`http://localhost:9001`) under `task-attachments/users/...`.
3. Click download to verify the Presigned GET URL opens the file.
4. Delete the attachment and confirm it disappears from both PostgreSQL and MinIO.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Signing with `http://minio:9000` and replacing the hostname string to `localhost:9000`:** That ALWAYS fails with `403 SignatureDoesNotMatch` because AWS Signature V4 hashes the `Host` header! Always initialize a dedicated `s3Signer` client with `S3_PUBLIC_ENDPOINT`.

> [!WARNING]
> **Missing `S3_FORCE_PATH_STYLE=true` for MinIO:** Without path-style URLs (`http://localhost:9000/task-attachments/...`), the AWS SDK tries virtual-host style (`http://task-attachments.localhost:9000/...`), which fails DNS resolution on many setups.

## Interview Deep-Dive

### Q: Why use S3 Presigned URLs instead of uploading files through your Express backend?
"Proxying file uploads through Express consumes server RAM, network bandwidth, and event-loop capacity—especially risky on a 512 MB Render container. With Presigned PUT URLs, Express only performs lightweight auth and validation (a few kilobytes of JSON) and delegates the heavy binary transfer directly between the user's browser and S3/R2 edge storage."

### Q: Why keep the bucket private and issue Presigned GET URLs instead of making the bucket public?
"Tasks and attachments are private per-user documents (such as receipts or PDFs). A public bucket exposes any guessable or leaked URL permanently. With a private bucket and 60-second Presigned GET URLs, every download enforces backend authorization first and links expire automatically."
