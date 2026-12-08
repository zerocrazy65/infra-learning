---
id: "02-02"
module: "02-local-frontend"
moduleTitle: "Local Frontend App"
order: 9
title: "Task Dashboard, File Upload UX & Cold-Start Handling"
subtitle: "Build TaskForm, TaskList, FileUploader, Render wake-up UX, and Vitest UI tests"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["React", "Tailwind CSS", "Fetch API", "Vitest", "Testing Library"]
checklist:
  - "Implement TaskForm and TaskList with status filtering and quick status toggle"
  - "Implement FileUploader performing the 3-step Presigned URL upload flow with client-side size/MIME checks"
  - "Add a slow-request cold-start banner when Render free tier takes > 3 seconds to wake up"
  - "Write and pass frontend component tests in src/__tests__/TaskList.test.tsx"
---

## Why This Matters

Infrastructure directly shapes user experience. Two cloud realities show up straight in your React code:
1. **Direct S3/R2 Presigned Uploads:** Your `FileUploader` component must validate file type/size locally, request a presigned `PUT` URL from Express, `PUT` the raw file bytes directly to R2/MinIO (without `credentials: 'include'`), and finally save the attachment metadata to Express.
2. **Render Free-Tier Cold Starts:** When a recruiter opens your live link after 15 minutes of idle time, the first API request takes ~30–50 seconds. Showing a friendly *"Waking up free-tier backend server..."* indicator after 3 seconds turns an apparent freeze into a polished engineering detail!

## Tools & Core Concepts

- **3-Step Client Upload Orchestration:**
  1. `POST /api/uploads/presign` → receives `{ uploadUrl, objectKey }`
  2. `PUT uploadUrl` with raw `file` body and exact `Content-Type` header → uploads directly to MinIO / R2
  3. `POST /api/tasks/:id/attachments` → persists metadata in PostgreSQL
- **Client-Side Guardrails (UX, not security):** Rejecting files > `5 MB` or non-image/PDF files before hitting the backend saves latency, while the backend enforces the authoritative check.
- **Vitest + `@testing-library/react`:** Tests rendered UI behavior (`TaskList` renders titles, status badges, and triggers callbacks) quickly in `jsdom`.

## Step-by-Step Build Guide

### 1. Build `src/components/FileUploader.tsx`

```tsx
import { useState } from 'react';
import { apiFetch } from '../lib/api';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

interface Props {
  taskId: string;
  onUploaded: () => void;
}

export function FileUploader({ taskId, onUploaded }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Only JPEG, PNG, WebP, and PDF files are allowed.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('File exceeds the 5 MB limit.');
      return;
    }

    setUploading(true);
    try {
      // Step 1: Request Presigned PUT URL from Express
      const { uploadUrl, objectKey } = await apiFetch<{
        uploadUrl: string;
        objectKey: string;
      }>('/api/uploads/presign', {
        method: 'POST',
        body: JSON.stringify({
          taskId,
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      });

      // Step 2: Upload raw binary directly to S3 / R2 / MinIO (NO credentials: 'include')
      const putRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Storage upload failed (${putRes.status})`);
      }

      // Step 3: Save metadata in PostgreSQL
      await apiFetch(`/api/tasks/${taskId}/attachments`, {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          objectKey,
        }),
      });

      onUploaded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div className="mt-2">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded border px-3 py-1.5 text-sm">
        <span>{uploading ? 'Uploading...' : 'Attach Image / PDF'}</span>
        <input
          type="file"
          className="hidden"
          accept={ALLOWED_TYPES.join(',')}
          disabled={uploading}
          onChange={handleFileChange}
        />
      </label>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
```

### 2. Cold-Start Wake-Up Indicator in `DashboardPage.tsx`

Use a 3-second timer whenever initial loading is active:

```tsx
const [wakingUp, setWakingUp] = useState(false);

useEffect(() => {
  if (!loadingTasks) {
    setWakingUp(false);
    return;
  }
  const timer = window.setTimeout(() => setWakingUp(true), 3000);
  return () => window.clearTimeout(timer);
}, [loadingTasks]);
```

When `wakingUp` is `true`, show a clear status notice: *"Waking up Render free-tier backend (~30s on first request after idle)..."*.

### 3. Write Frontend Component Test (`src/__tests__/TaskList.test.tsx`)

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TaskList } from '../components/TaskList';

describe('TaskList', () => {
  it('renders task titles and empty state accurately', () => {
    render(
      <TaskList
        tasks={[
          {
            id: 't1',
            title: 'Configure Nginx reverse proxy',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
            attachments: [],
          },
        ]}
        onToggleStatus={vi.fn()}
        onDelete={vi.fn()}
        onRefresh={vi.fn()}
      />
    );

    expect(screen.getByText('Configure Nginx reverse proxy')).toBeTruthy();
  });
});
```

## Verification Checkpoint

Run frontend typecheck, tests, and production bundle check:

```bash
cd apps/task-tracker/frontend
npm run typecheck && npm test && npm run build
```

Expected: Zero TypeScript errors, Vitest passes, and `dist/` builds cleanly.

## Common Pitfalls & Troubleshooting

> [!PITFALL]
> **Sending `credentials: 'include'` to the S3/R2 Presigned URL:** Never reuse `apiFetch` for Step 2 (`PUT uploadUrl`). S3/R2 presigned URLs authenticate via query-string HMAC signatures; sending cookies triggers CORS preflight failures if the bucket CORS does not allow credentials.

> [!WARNING]
> **`Content-Type` header mismatch on Presigned PUT:** The `Content-Type` header in `fetch(uploadUrl, { method: 'PUT' })` MUST match the exact `ContentType` used when the backend signed the `PutObjectCommand`—otherwise S3/R2 returns `403 SignatureDoesNotMatch`.

## Interview Deep-Dive

### Q: Why validate file size and MIME type on BOTH the frontend and the backend?
"Frontend validation gives instant UX feedback and avoids unnecessary network round trips, but anyone can bypass the browser with `curl`. Backend validation on `/api/uploads/presign` (plus signing the exact `ContentType` and `ContentLength` into the S3 signature) is the real security boundary."

### Q: What happens if Step 2 (upload to R2) succeeds, but the user closes the tab before Step 3 (saving DB metadata)?
"That leaves an **orphaned object** in the bucket. In production, you mitigate this with an S3/R2 **Lifecycle Rule** that auto-deletes unconfirmed objects under a `tmp/` prefix after 24 hours, or a periodic cleanup job comparing bucket keys against PostgreSQL."
