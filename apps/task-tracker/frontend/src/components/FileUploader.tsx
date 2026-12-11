import { useState, type ChangeEvent } from 'react';
import { AlertCircle, Loader2, Paperclip } from 'lucide-react';
import { apiFetch } from '../lib/api';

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
  /** Optional local preview handler when running in preview mode or tests */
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
      if (onPreviewAttach) {
        onPreviewAttach(taskId, file);
        onUploaded();
        return;
      }

      // Step 1: Request a short-lived Presigned PUT URL from Express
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

      // Step 2: Upload raw bytes directly to S3 / R2 / MinIO (never send credentials: 'include')
      const putRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Storage upload failed (${putRes.status})`);
      }

      // Step 3: Persist attachment metadata in PostgreSQL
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
      setError(
        err instanceof Error ? err.message : 'Upload failed. Please try again.'
      );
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
