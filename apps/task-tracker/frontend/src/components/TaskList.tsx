import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock3,
  Download,
  FileImage,
  FileText,
  Inbox,
  Paperclip,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { Attachment, Task, TaskPriority, TaskStatus } from '../types/task';
import { FileUploader } from './FileUploader';

interface TaskListProps {
  tasks: Task[];
  onToggleStatus: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onRefresh: () => void;
  onEdit?: (task: Task) => void;
  onDownloadAttachment?: (attachment: Attachment) => void;
  onDeleteAttachment?: (attachmentId: string, taskId: string) => void;
  onPreviewAttach?: (taskId: string, file: File) => void;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onCreateFirstTask?: () => void;
}

const STATUS_META: Record<
  TaskStatus,
  { label: string; className: string; nextLabel: string }
> = {
  TODO: {
    label: 'To Do',
    className:
      'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-200/80',
    nextLabel: 'Move to In Progress',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    className:
      'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200 hover:bg-blue-100/80',
    nextLabel: 'Mark as Completed',
  },
  DONE: {
    label: 'Completed',
    className:
      'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100/80',
    nextLabel: 'Reopen as To Do',
  },
};

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; dotClass: string; textClass: string }
> = {
  HIGH: {
    label: 'High',
    dotClass: 'bg-rose-500',
    textClass: 'text-rose-700 font-medium',
  },
  MEDIUM: {
    label: 'Medium',
    dotClass: 'bg-amber-500',
    textClass: 'text-[var(--color-ink-secondary)]',
  },
  LOW: {
    label: 'Low',
    dotClass: 'bg-slate-400',
    textClass: 'text-[var(--color-ink-muted)]',
  },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseLocalDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day);
  }
  const fallback = new Date(iso);
  if (Number.isNaN(fallback.getTime())) return null;
  fallback.setHours(0, 0, 0, 0);
  return fallback;
}

function formatDueDate(iso?: string | null): {
  label: string;
  isOverdue: boolean;
  isSoon: boolean;
} | null {
  if (!iso) return null;
  const compareDate = parseLocalDate(iso);
  if (!compareDate) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.round(
    (compareDate.getTime() - today.getTime()) / 86400000
  );

  if (diffDays === 0) {
    return { label: 'Today', isOverdue: false, isSoon: true };
  }
  if (diffDays === 1) {
    return { label: 'Tomorrow', isOverdue: false, isSoon: true };
  }

  const label = compareDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year:
      compareDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });

  return {
    label,
    isOverdue: diffDays < 0,
    isSoon: false,
  };
}

function StatusIcon({ status }: { status: TaskStatus }) {
  if (status === 'DONE') {
    return (
      <CheckCircle2
        className="h-[18px] w-[18px] text-emerald-600"
        strokeWidth={2}
      />
    );
  }
  if (status === 'IN_PROGRESS') {
    return (
      <Clock3
        className="h-[18px] w-[18px] text-[var(--color-accent)]"
        strokeWidth={1.9}
      />
    );
  }
  return (
    <Circle
      className="h-[18px] w-[18px] text-slate-300 transition-colors group-hover/check:text-slate-400"
      strokeWidth={1.75}
    />
  );
}

function TaskSkeleton() {
  return (
    <div
      className="divide-y divide-[var(--color-border)]"
      aria-label="Loading tasks"
      role="status"
      aria-busy="true"
    >
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="flex items-center justify-between gap-4 px-4 py-4 md:px-5"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="h-5 w-5 rounded-full bg-[var(--color-surface-subtle)] animate-pulse" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-2/3 rounded bg-[var(--color-surface-subtle)] animate-pulse" />
              <div className="h-3 w-1/3 rounded bg-[var(--color-surface-subtle)] animate-pulse" />
            </div>
          </div>
          <div className="h-6 w-20 rounded-full bg-[var(--color-surface-subtle)] animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export function TaskList({
  tasks,
  onToggleStatus,
  onDelete,
  onRefresh,
  onEdit,
  onDownloadAttachment,
  onDeleteAttachment,
  onPreviewAttach,
  loading = false,
  emptyTitle = 'No tasks in this view',
  emptyDescription = 'Add a task to track your work, set priorities, and attach supporting images or PDFs.',
  onCreateFirstTask,
}: TaskListProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  function toggleExpanded(taskId: string) {
    setExpandedIds((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  }

  if (loading) {
    return <TaskSkeleton />;
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-surface-subtle)] text-[var(--color-ink-muted)]">
          <Inbox className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h3 className="text-sm font-semibold text-[var(--color-ink)]">
          {emptyTitle}
        </h3>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--color-ink-muted)]">
          {emptyDescription}
        </p>
        {onCreateFirstTask && (
          <button
            type="button"
            onClick={onCreateFirstTask}
            className="mt-4 inline-flex min-h-[38px] items-center justify-center rounded-xl bg-[var(--color-accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)]"
          >
            Create your first task
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      {/* Desktop table header */}
      <div className="hidden border-y border-[var(--color-border)] bg-[var(--color-canvas)] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] md:grid md:grid-cols-[minmax(0,1fr)_92px_108px_118px_116px] md:items-center md:gap-4">
        <span>Task</span>
        <span>Priority</span>
        <span>Due Date</span>
        <span>Status</span>
        <span className="text-right">Actions</span>
      </div>

      <ul className="divide-y divide-[var(--color-border)]" role="list">
        {tasks.map((task) => {
          const statusInfo = STATUS_META[task.status];
          const priorityInfo = PRIORITY_META[task.priority];
          const due = formatDueDate(task.dueDate);
          const isDone = task.status === 'DONE';
          const isConfirmingDelete = confirmDeleteId === task.id;
          const isExpanded = Boolean(expandedIds[task.id]);

          return (
            <li
              key={task.id}
              className="transition-colors duration-150 hover:bg-[var(--color-canvas)]/70"
            >
              {/* Main row: structured mobile stack / desktop 5-column table */}
              <div className="grid grid-cols-1 gap-2.5 px-4 py-3.5 md:grid-cols-[minmax(0,1fr)_92px_108px_118px_116px] md:items-center md:gap-4 md:px-5">
                {/* Col 1: Status check + Task title/description + expand toggle */}
                <div className="flex min-w-0 items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleStatus(task)}
                    title={statusInfo.nextLabel}
                    aria-label={`${statusInfo.nextLabel}: ${task.title}`}
                    className="group/check -ml-1.5 -mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-surface-subtle)]"
                  >
                    <StatusIcon status={task.status} />
                  </button>

                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleExpanded(task.id)}
                        className="min-w-0 flex-1 overflow-hidden text-left"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`truncate text-sm font-medium leading-snug ${
                              isDone
                                ? 'text-[var(--color-ink-muted)] line-through'
                                : 'text-[var(--color-ink)]'
                            }`}
                          >
                            {task.title}
                          </span>
                          {task.attachments.length > 0 && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[var(--color-surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[var(--color-ink-secondary)]">
                              <Paperclip
                                className="h-3 w-3 text-[var(--color-ink-muted)]"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              {task.attachments.length}
                            </span>
                          )}
                        </span>
                        {task.description && (
                          <span className="mt-0.5 block truncate text-xs text-[var(--color-ink-muted)]">
                            {task.description}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleExpanded(task.id)}
                        aria-expanded={isExpanded}
                        aria-label={`Toggle details and files for ${task.title}`}
                        title={isExpanded ? 'Hide details' : 'Show details & files'}
                        className="-mr-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                        ) : (
                          <ChevronDown
                            className="h-3.5 w-3.5"
                            strokeWidth={1.75}
                          />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Mobile bottom row / Desktop table columns 2..5 */}
                <div className="flex items-center justify-between gap-2 pl-9 md:contents">
                  {/* Mobile left metadata group / Desktop separate cells */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 md:contents">
                    {/* Col 2: Priority */}
                    <div className="inline-flex items-center gap-1.5 text-xs">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${priorityInfo.dotClass}`}
                        aria-hidden="true"
                      />
                      <span className={priorityInfo.textClass}>
                        {priorityInfo.label}
                      </span>
                    </div>

                    {/* Col 3: Due date */}
                    <div className="text-xs tabular-nums">
                      {due ? (
                        <span
                          className={`inline-flex items-center gap-1 whitespace-nowrap ${
                            due.isOverdue && !isDone
                              ? 'font-medium text-[var(--color-danger)]'
                              : due.isSoon && !isDone
                                ? 'font-medium text-amber-700'
                                : 'text-[var(--color-ink-muted)]'
                          }`}
                        >
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>{due.label}</span>
                        </span>
                      ) : (
                        <span className="text-[var(--color-ink-muted)]/50">
                          —
                        </span>
                      )}
                    </div>

                    {/* Col 4: Status pill */}
                    <div>
                      <button
                        type="button"
                        onClick={() => onToggleStatus(task)}
                        title={statusInfo.nextLabel}
                        className={`inline-flex min-h-[26px] items-center justify-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors duration-150 ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </button>
                    </div>
                  </div>

                  {/* Col 5: Actions (swap cleanly during delete confirmation so width never overflows) */}
                  <div className="flex shrink-0 items-center justify-end gap-1">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            onDelete(task.id);
                          }}
                          className="rounded-lg bg-[var(--color-danger)] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-rose-700"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[var(--color-border)] bg-white px-2 py-1 text-[11px] font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(task)}
                            aria-label={`Edit ${task.title}`}
                            title="Edit task"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(task.id)}
                          aria-label={`Delete ${task.title}`}
                          title="Delete task"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Expandable inline details, attachments & FileUploader tray */}
              {isExpanded && (
                <div className="animate-reveal-down border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-3.5 pl-12 md:px-5 md:pl-14">
                  {task.description && (
                    <p className="mb-3 max-w-[68ch] text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                      {task.description}
                    </p>
                  )}

                  {task.attachments.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {task.attachments.map((att) => {
                        const isPdf = att.mimeType === 'application/pdf';
                        return (
                          <div
                            key={att.id}
                            className="inline-flex max-w-full items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white py-1 pl-2.5 pr-1 text-xs"
                          >
                            {isPdf ? (
                              <FileText
                                className="h-3.5 w-3.5 shrink-0 text-rose-500"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            ) : (
                              <FileImage
                                className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            )}
                            <span className="max-w-[160px] truncate font-medium text-[var(--color-ink)] sm:max-w-[220px]">
                              {att.fileName}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--color-ink-muted)]">
                              {formatFileSize(att.sizeBytes)}
                            </span>
                            {onDownloadAttachment && (
                              <button
                                type="button"
                                onClick={() => onDownloadAttachment(att)}
                                aria-label={`Download ${att.fileName}`}
                                title="Download file"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-accent)]"
                              >
                                <Download
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.75}
                                />
                              </button>
                            )}
                            {onDeleteAttachment && (
                              <button
                                type="button"
                                onClick={() =>
                                  onDeleteAttachment(att.id, task.id)
                                }
                                aria-label={`Remove ${att.fileName}`}
                                title="Remove file"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.75}
                                />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <FileUploader
                    taskId={task.id}
                    onUploaded={onRefresh}
                    onPreviewAttach={onPreviewAttach}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
