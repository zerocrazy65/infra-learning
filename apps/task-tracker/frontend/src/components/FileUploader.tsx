import { useState, type ChangeEvent } from 'react';
import { AlertCircle, Loader2, Paperclip } from 'lucide-react';

export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

interface FileUploaderProps {
  taskId: string;
  onUploaded: () => void;
  /** Optional local preview handler before Module 02 presigned upload is wired */
  onPreviewAttach?: (taskId: string, file: File) => void;
  disabled?: boolean;
}

export function FileUploader({
  taskId,
  onUploaded,
  onPreviewAttach,
  disabled = false,
}: FileUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (
      !ALLOWED_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_MIME_TYPES)[number]
      )
    ) {
      setError('Only JPEG, PNG, WebP, and PDF files are supported.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError('File size must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      /**
       * TODO (Module 02 — Chapter 02-02):
       * Implement the 3-step Presigned URL upload flow here:
       * 1. POST /api/uploads/presign with { taskId, fileName, mimeType, sizeBytes }
       * 2. fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file })
       *    (IMPORTANT: Do NOT pass credentials: 'include' to S3/R2/MinIO!)
       * 3. POST /api/tasks/${taskId}/attachments with { fileName, mimeType, sizeBytes, objectKey }
       * 4. Call onUploaded() to refresh the task list.
       */
      if (onPreviewAttach) {
        onPreviewAttach(taskId, file);
        onUploaded();
      } else {
        setError(
          'Upload logic not connected yet — implement the 3-step Presigned URL flow in FileUploader.tsx (Module 02-02).'
        );
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  const isDisabled = disabled || uploading;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <label
          className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-canvas)] hover:text-[var(--color-ink)] ${
            isDisabled ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          {uploading ? (
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-[var(--color-accent)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <Paperclip
              className="h-3.5 w-3.5 text-[var(--color-ink-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <span>{uploading ? 'Uploading...' : 'Attach file'}</span>
          <input
            type="file"
            className="sr-only"
            accept={ALLOWED_MIME_TYPES.join(',')}
            disabled={isDisabled}
            onChange={handleFileChange}
          />
        </label>
        <span className="font-mono text-[11px] text-[var(--color-ink-muted)]">
          JPG, PNG, WebP, PDF · max 5 MB
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-1.5 text-xs text-[var(--color-danger)]"
        >
          <AlertCircle
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
