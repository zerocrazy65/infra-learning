import { useState, type FormEvent } from 'react';
import { Download, FileImage, FileText, Loader2, Trash2, X } from 'lucide-react';
import type {
  Attachment,
  CreateTaskInput,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types/task';
import { FileUploader } from './FileUploader';

interface TaskFormProps {
  formId?: string;
  initialTask?: Task | null;
  submitting?: boolean;
  onSubmit: (data: CreateTaskInput) => Promise<void> | void;
  onCancel?: () => void;
  /** Optional attachment handlers shown when editing an existing task inside SlideOver */
  onRefreshAttachments?: () => void;
  onDownloadAttachment?: (attachment: Attachment) => void;
  onDeleteAttachment?: (attachmentId: string, taskId: string) => void;
  onPreviewAttach?: (taskId: string, file: File) => void;
  /** Hide built-in action buttons when SlideOver renders them in its sticky footer */
  hideActions?: boolean;
}

const STATUS_OPTIONS: {
  value: TaskStatus;
  label: string;
  activeClass: string;
}[] = [
  {
    value: 'TODO',
    label: 'To Do',
    activeClass: 'border-slate-300 bg-slate-100 text-slate-800',
  },
  {
    value: 'IN_PROGRESS',
    label: 'In Progress',
    activeClass: 'border-blue-300 bg-blue-50 text-blue-700',
  },
  {
    value: 'DONE',
    label: 'Completed',
    activeClass: 'border-emerald-300 bg-emerald-50 text-emerald-700',
  },
];

const PRIORITY_OPTIONS: {
  value: TaskPriority;
  label: string;
  dotClass: string;
  activeClass: string;
}[] = [
  {
    value: 'LOW',
    label: 'Low',
    dotClass: 'bg-slate-400',
    activeClass: 'border-slate-300 bg-slate-100 text-slate-800',
  },
  {
    value: 'MEDIUM',
    label: 'Medium',
    dotClass: 'bg-amber-500',
    activeClass: 'border-amber-300 bg-amber-50 text-amber-800',
  },
  {
    value: 'HIGH',
    label: 'High',
    dotClass: 'bg-rose-500',
    activeClass: 'border-rose-300 bg-rose-50 text-rose-700',
  },
];

function toDateInputValue(iso?: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function TaskForm({
  formId = 'task-form',
  initialTask = null,
  submitting = false,
  onSubmit,
  onCancel,
  onRefreshAttachments,
  onDownloadAttachment,
  onDeleteAttachment,
  onPreviewAttach,
  hideActions = false,
}: TaskFormProps) {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [description, setDescription] = useState(
    initialTask?.description ?? ''
  );
  const [status, setStatus] = useState<TaskStatus>(
    initialTask?.status ?? 'TODO'
  );
  const [priority, setPriority] = useState<TaskPriority>(
    initialTask?.priority ?? 'MEDIUM'
  );
  const [dueDate, setDueDate] = useState(
    toDateInputValue(initialTask?.dueDate)
  );
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(initialTask);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Please enter a task name.');
      return;
    }
    if (trimmed.length > 160) {
      setError('Task name must be 160 characters or fewer.');
      return;
    }

    setError(null);
    await onSubmit({
      title: trimmed,
      description: description.trim() || undefined,
      status,
      priority,
      dueDate: dueDate ? `${dueDate}T00:00:00.000Z` : null,
    });
  }

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="task-title"
            className="block text-xs font-medium text-[var(--color-ink-secondary)]"
          >
            Task name <span className="text-[var(--color-danger)]">*</span>
          </label>
          {title.length > 120 && (
            <span className="font-mono text-[11px] tabular-nums text-[var(--color-ink-muted)]">
              {title.length}/160
            </span>
          )}
        </div>
        <input
          id="task-title"
          type="text"
          required
          autoFocus={!isEditing}
          maxLength={160}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g., Configure Cloudflare R2 CORS policy"
          disabled={submitting}
          className="min-h-[42px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/70 transition-colors focus:border-[var(--color-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
        />
      </div>

      <div>
        <label
          htmlFor="task-description"
          className="mb-1.5 block text-xs font-medium text-[var(--color-ink-secondary)]"
        >
          Notes
        </label>
        <textarea
          id="task-description"
          rows={3}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional details, acceptance criteria, or links..."
          disabled={submitting}
          className="w-full resize-y rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/70 transition-colors focus:border-[var(--color-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
        />
      </div>

      {/* Status pill selector */}
      <fieldset>
        <legend className="mb-2 block text-xs font-medium text-[var(--color-ink-secondary)]">
          Status
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {STATUS_OPTIONS.map((opt) => {
            const active = status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                disabled={submitting}
                onClick={() => setStatus(opt.value)}
                className={`min-h-[38px] rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? opt.activeClass
                    : 'border-[var(--color-border)] bg-white text-[var(--color-ink-secondary)] hover:bg-[var(--color-canvas)] hover:text-[var(--color-ink)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Priority pill selector */}
      <fieldset>
        <legend className="mb-2 block text-xs font-medium text-[var(--color-ink-secondary)]">
          Priority
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {PRIORITY_OPTIONS.map((opt) => {
            const active = priority === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                disabled={submitting}
                onClick={() => setPriority(opt.value)}
                className={`inline-flex min-h-[38px] items-center justify-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? opt.activeClass
                    : 'border-[var(--color-border)] bg-white text-[var(--color-ink-secondary)] hover:bg-[var(--color-canvas)] hover:text-[var(--color-ink)]'
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass}`}
                  aria-hidden="true"
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Due date */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="task-due-date"
            className="block text-xs font-medium text-[var(--color-ink-secondary)]"
          >
            Due date
          </label>
          {dueDate && (
            <button
              type="button"
              onClick={() => setDueDate('')}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
            >
              <X className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
        <input
          id="task-due-date"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          disabled={submitting}
          className="min-h-[42px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2 text-sm text-[var(--color-ink)] tabular-nums transition-colors focus:border-[var(--color-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
        />
      </div>

      {/* Attachments section when editing an existing task */}
      {isEditing && initialTask && (
        <div className="border-t border-[var(--color-border)] pt-4">
          <span className="mb-2.5 block text-xs font-medium text-[var(--color-ink-secondary)]">
            Attachments ({initialTask.attachments.length})
          </span>

          {initialTask.attachments.length > 0 && (
            <ul className="mb-3 space-y-2">
              {initialTask.attachments.map((att) => {
                const isPdf = att.mimeType === 'application/pdf';
                return (
                  <li
                    key={att.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {isPdf ? (
                        <FileText
                          className="h-4 w-4 shrink-0 text-rose-500"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ) : (
                        <FileImage
                          className="h-4 w-4 shrink-0 text-[var(--color-accent)]"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--color-ink)]">
                          {att.fileName}
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-[var(--color-ink-muted)]">
                          {formatFileSize(att.sizeBytes)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      {onDownloadAttachment && (
                        <button
                          type="button"
                          onClick={() => onDownloadAttachment(att)}
                          aria-label={`Download ${att.fileName}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition-colors hover:bg-white hover:text-[var(--color-accent)]"
                        >
                          <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                      {onDeleteAttachment && (
                        <button
                          type="button"
                          onClick={() =>
                            onDeleteAttachment(att.id, initialTask.id)
                          }
                          aria-label={`Remove ${att.fileName}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <FileUploader
            taskId={initialTask.id}
            onUploaded={onRefreshAttachments ?? (() => {})}
            onPreviewAttach={onPreviewAttach}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-[var(--color-danger)]">
          {error}
        </p>
      )}

      {!hideActions && (
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[var(--color-border)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)] disabled:opacity-60"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
            )}
            <span>{isEditing ? 'Save changes' : 'Create task'}</span>
          </button>
        </div>
      )}
    </form>
  );
}
