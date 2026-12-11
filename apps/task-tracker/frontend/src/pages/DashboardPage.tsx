import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock3,
  ListChecks,
  Paperclip,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Select, type SelectOption } from '../components/ui/Select';
import { SlideOver } from '../components/ui/SlideOver';
import { ColdStartBanner } from '../components/ColdStartBanner';
import { TaskForm } from '../components/TaskForm';
import { TaskList } from '../components/TaskList';
import { WORKSPACE_NAV_GROUPS } from '../config/navigation';
import type {
  Attachment,
  CreateTaskInput,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types/task';

type StatusFilter = 'ALL' | TaskStatus;
type PriorityFilter = 'ALL' | TaskPriority;
type SortOrder = 'DEFAULT' | 'DUE_ASC' | 'PRIORITY_DESC';

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'TODO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'DONE', label: 'Completed' },
];

const PRIORITY_OPTIONS: SelectOption<PriorityFilter>[] = [
  { value: 'ALL', label: 'All priorities' },
  { value: 'HIGH', label: 'High priority', dotClass: 'bg-rose-500' },
  { value: 'MEDIUM', label: 'Medium priority', dotClass: 'bg-amber-500' },
  { value: 'LOW', label: 'Low priority', dotClass: 'bg-slate-400' },
];

const SORT_OPTIONS: SelectOption<SortOrder>[] = [
  { value: 'DEFAULT', label: 'Sort: Default' },
  { value: 'DUE_ASC', label: 'Sort: Due date' },
  { value: 'PRIORITY_DESC', label: 'Sort: Priority' },
];

const PRIORITY_RANK: Record<TaskPriority, number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  TODO: 'IN_PROGRESS',
  IN_PROGRESS: 'DONE',
  DONE: 'TODO',
};

function offsetDateIso(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}T00:00:00.000Z`;
}

const PREVIEW_TASKS: Task[] = [
  {
    id: 'preview-1',
    title: 'Connect React API client with credentials: include',
    description:
      'Implement src/lib/api.ts and wire AuthContext to /api/auth/me in Module 02-01.',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    dueDate: offsetDateIso(1),
    attachments: [
      {
        id: 'att-1',
        taskId: 'preview-1',
        fileName: 'auth-cookie-flow.png',
        mimeType: 'image/png',
        sizeBytes: 184320,
      },
    ],
  },
  {
    id: 'preview-2',
    title: 'Implement 3-step S3 Presigned URL upload',
    description:
      'Request presigned PUT URL, upload file directly to MinIO/R2, then persist metadata.',
    status: 'TODO',
    priority: 'HIGH',
    dueDate: offsetDateIso(4),
    attachments: [
      {
        id: 'att-2',
        taskId: 'preview-2',
        fileName: 'r2-cors-policy.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 412672,
      },
    ],
  },
  {
    id: 'preview-3',
    title: 'Verify backend Vitest suite & Prisma migrations',
    description:
      'Module 01 backend API, auth guard, and health endpoint checks.',
    status: 'DONE',
    priority: 'MEDIUM',
    dueDate: null,
    attachments: [],
  },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getFormattedToday(): string {
  return new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function DashboardPage() {
  const { user, isPreviewMode } = useAuth();
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);

  // TODO (Module 02 — Chapter 02-02): Replace local preview state with GET /api/tasks
  const [tasks, setTasks] = useState<Task[]>(PREVIEW_TASKS);
  const [loadingTasks] = useState(false);

  // TODO (Module 02 — Chapter 02-02): Add 3-second Render Cold Start timer tied to `loadingTasks`
  const [wakingUp] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('ALL');
  const [sortOrder, setSortOrder] = useState<SortOrder>('DEFAULT');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // SlideOver state for Create / Edit task
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewBannerDismissed, setPreviewBannerDismissed] = useState(false);

  const editingTask = useMemo(
    () =>
      editingTaskId ? tasks.find((t) => t.id === editingTaskId) ?? null : null,
    [tasks, editingTaskId]
  );

  // Keyboard shortcut Cmd/Ctrl + K to focus whichever search input is visible
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const desktopEl = desktopSearchRef.current;
        if (desktopEl && desktopEl.offsetParent !== null) {
          desktopEl.focus();
        } else {
          mobileSearchRef.current?.focus();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const stats = useMemo(() => {
    const todo = tasks.filter((t) => t.status === 'TODO').length;
    const inProgress = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
    const done = tasks.filter((t) => t.status === 'DONE').length;
    const attachments = tasks.reduce((sum, t) => sum + t.attachments.length, 0);
    return {
      ALL: tasks.length,
      TODO: todo,
      IN_PROGRESS: inProgress,
      DONE: done,
      attachments,
    };
  }, [tasks]);

  const navGroups = useMemo(
    () =>
      WORKSPACE_NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.map((item) =>
          item.id === 'tasks' ? { ...item, badge: stats.ALL } : item
        ),
      })),
    [stats.ALL]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = tasks.filter((task) => {
      if (statusFilter !== 'ALL' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) {
        return false;
      }
      if (q) {
        const hay = `${task.title} ${task.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortOrder === 'DUE_ASC') {
      return [...matched].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }

    if (sortOrder === 'PRIORITY_DESC') {
      return [...matched].sort(
        (a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]
      );
    }

    return matched;
  }, [tasks, statusFilter, priorityFilter, searchQuery, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleTasks = filteredTasks.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  function openCreateDrawer() {
    setEditingTaskId(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(task: Task) {
    setEditingTaskId(task.id);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setEditingTaskId(null);
  }

  function toggleQuickStatusFilter(status: TaskStatus) {
    setStatusFilter((prev) => (prev === status ? 'ALL' : status));
    setPage(1);
  }

  function handleSaveTask(input: CreateTaskInput) {
    if (editingTask) {
      // TODO (Module 02 — Chapter 02-02): Call PATCH /api/tasks/${editingTask.id} via apiFetch
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTask.id
            ? {
                ...t,
                title: input.title,
                description: input.description ?? null,
                status: input.status ?? t.status,
                priority: input.priority ?? t.priority,
                dueDate: input.dueDate ?? null,
              }
            : t
        )
      );
    } else {
      // TODO (Module 02 — Chapter 02-02): Call POST /api/tasks via apiFetch
      const created: Task = {
        id: `local-${Date.now()}`,
        title: input.title,
        description: input.description ?? null,
        status: input.status ?? 'TODO',
        priority: input.priority ?? 'MEDIUM',
        dueDate: input.dueDate ?? null,
        attachments: [],
      };
      setTasks((prev) => [created, ...prev]);
    }
    closeDrawer();
  }

  function handleToggleStatus(task: Task) {
    const nextStatus = NEXT_STATUS[task.status];
    // TODO (Module 02 — Chapter 02-02): Call PATCH /api/tasks/${task.id} with { status: nextStatus }
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );
  }

  function handleDeleteTask(taskId: string) {
    // TODO (Module 02 — Chapter 02-02): Call DELETE /api/tasks/${taskId} via apiFetch
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }

  function handleDownloadAttachment(attachment: Attachment) {
    // TODO (Module 03 — Chapter 03-01): Call GET /api/attachments/${attachment.id}/download and open presigned URL
    setNotice(
      `Download preview for "${attachment.fileName}" — connect GET /api/attachments/:id/download in Module 03.`
    );
  }

  function handleDeleteAttachment(attachmentId: string, taskId: string) {
    // TODO (Module 03 — Chapter 03-01): Call DELETE /api/attachments/${attachmentId}
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, attachments: t.attachments.filter((a) => a.id !== attachmentId) }
          : t
      )
    );
  }

  function handlePreviewAttach(taskId: string, file: File) {
    const previewAttachment: Attachment = {
      id: `local-att-${Date.now()}`,
      taskId,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    };
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, attachments: [...t.attachments, previewAttachment] }
          : t
      )
    );
    setNotice(
      `Attached "${file.name}" locally in Preview Mode — wire Presigned URL upload in Module 02-02 to persist to S3/R2.`
    );
  }

  function handleRefreshTasks() {
    // TODO (Module 02 — Chapter 02-02): Refetch GET /api/tasks from backend
  }

  function handleResetFilters() {
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setSortOrder('DEFAULT');
    setSearchQuery('');
    setPage(1);
  }

  const firstName = (user?.name || 'Developer').split(' ')[0];
  const hasActiveFilter =
    statusFilter !== 'ALL' ||
    priorityFilter !== 'ALL' ||
    sortOrder !== 'DEFAULT' ||
    searchQuery.trim() !== '';

  const desktopSearch = (
    <div className="relative w-full max-w-md">
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <input
        ref={desktopSearchRef}
        type="text"
        value={searchQuery}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          setPage(1);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            if (searchQuery) {
              setSearchQuery('');
              setPage(1);
            } else {
              e.currentTarget.blur();
            }
          }
        }}
        placeholder="Search tasks or notes..."
        aria-label="Search tasks"
        className="h-9 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] py-1.5 pl-10 pr-12 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/80 transition-colors focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
      />
      {searchQuery ? (
        <button
          type="button"
          onClick={() => {
            setSearchQuery('');
            setPage(1);
            desktopSearchRef.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      ) : (
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-[var(--color-border)] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-ink-muted)]">
          ⌘K
        </kbd>
      )}
    </div>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={openCreateDrawer}
      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)] lg:px-4 lg:text-sm"
    >
      <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      <span>New Task</span>
    </button>
  );

  return (
    <AppShell
      navGroups={navGroups}
      topBarSearch={desktopSearch}
      topBarAction={primaryAction}
    >
      <div className="space-y-6">
        {/* Greeting + Date */}
        <div>
          <p className="text-xs font-medium text-[var(--color-ink-muted)]">
            {getFormattedToday()}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--color-ink)] sm:text-[28px]">
            {getGreeting()}, {firstName}
          </h1>
        </div>

        {/* Interactive Summary Strip (ordered by workflow: To Do -> In Progress -> Completed -> Files) */}
        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          aria-label="Task summary"
        >
          <button
            type="button"
            onClick={() => toggleQuickStatusFilter('TODO')}
            aria-pressed={statusFilter === 'TODO'}
            className={`flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-left transition-colors ${
              statusFilter === 'TODO'
                ? 'border-slate-400 ring-1 ring-slate-400/30'
                : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Circle className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-semibold leading-tight tabular-nums text-[var(--color-ink)]">
                {stats.TODO}
              </span>
              <span className="block text-xs text-[var(--color-ink-muted)]">
                To Do
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleQuickStatusFilter('IN_PROGRESS')}
            aria-pressed={statusFilter === 'IN_PROGRESS'}
            className={`flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-left transition-colors ${
              statusFilter === 'IN_PROGRESS'
                ? 'border-[var(--color-accent)] ring-1 ring-blue-500/20'
                : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[var(--color-accent)]">
              <Clock3 className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-semibold leading-tight tabular-nums text-[var(--color-ink)]">
                {stats.IN_PROGRESS}
              </span>
              <span className="block text-xs text-[var(--color-ink-muted)]">
                In Progress
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleQuickStatusFilter('DONE')}
            aria-pressed={statusFilter === 'DONE'}
            className={`flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-left transition-colors ${
              statusFilter === 'DONE'
                ? 'border-emerald-500 ring-1 ring-emerald-500/20'
                : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2
                className="h-4 w-4"
                strokeWidth={1.9}
                aria-hidden="true"
              />
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-semibold leading-tight tabular-nums text-[var(--color-ink)]">
                {stats.DONE}
              </span>
              <span className="block text-xs text-[var(--color-ink-muted)]">
                Completed
              </span>
            </span>
          </button>

          <div className="flex items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--color-surface-subtle)] text-[var(--color-ink-secondary)]">
              <Paperclip
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-semibold leading-tight tabular-nums text-[var(--color-ink)]">
                {stats.attachments}
              </span>
              <span className="block text-xs text-[var(--color-ink-muted)]">
                Files
              </span>
            </span>
          </div>
        </div>

        {isPreviewMode && !previewBannerDismissed && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-[var(--color-accent-border)] bg-[var(--color-accent-soft)] px-4 py-2.5 text-xs text-blue-950">
            <p className="leading-relaxed">
              <strong className="font-semibold">UI Preview Mode:</strong>{' '}
              Changes stay in local memory until Module 02 connects{' '}
              <code className="font-mono">src/lib/api.ts</code> and your Express
              backend.
            </p>
            <button
              type="button"
              onClick={() => setPreviewBannerDismissed(true)}
              aria-label="Dismiss preview notice"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-blue-800/70 transition-colors hover:bg-blue-100 hover:text-blue-950"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        )}

        <ColdStartBanner visible={wakingUp} />

        {notice && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-white px-4 py-2.5 text-xs text-[var(--color-ink-secondary)]"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* Mobile search */}
        <div className="relative lg:hidden">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            ref={mobileSearchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search tasks or notes..."
            aria-label="Search tasks on mobile"
            className="min-h-[42px] w-full rounded-xl border border-[var(--color-border)] bg-white py-2 pl-10 pr-10 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/80 transition-colors focus:border-[var(--color-accent)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPage(1);
                mobileSearchRef.current?.focus();
              }}
              aria-label="Clear mobile search"
              className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Main My Tasks Card with built-in Status, Priority & Sort controls */}
        <section className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-white">
          <div className="flex flex-col gap-3 px-4 py-3.5 md:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2.5">
              <ListChecks
                className="h-4 w-4 text-[var(--color-ink-muted)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                My Tasks
              </h2>
              <span className="rounded-full bg-[var(--color-surface-subtle)] px-2 py-0.5 font-mono text-xs tabular-nums text-[var(--color-ink-secondary)]">
                {filteredTasks.length}
              </span>
            </div>

            {/* In-card filter controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-[var(--color-surface-subtle)] p-1"
                role="tablist"
                aria-label="Filter by status"
              >
                {STATUS_FILTERS.map((tab) => {
                  const active = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setStatusFilter(tab.value);
                        setPage(1);
                      }}
                      className={`min-h-[28px] whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                        active
                          ? 'bg-white text-[var(--color-ink)] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <Select
                ariaLabel="Filter by priority"
                value={priorityFilter}
                onValueChange={(next) => {
                  setPriorityFilter(next);
                  setPage(1);
                }}
                options={PRIORITY_OPTIONS}
                className="min-w-[138px]"
              />

              <Select
                ariaLabel="Sort tasks"
                value={sortOrder}
                onValueChange={(next) => {
                  setSortOrder(next);
                  setPage(1);
                }}
                options={SORT_OPTIONS}
                className="min-w-[132px]"
              />

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          <TaskList
            tasks={visibleTasks}
            loading={loadingTasks}
            onToggleStatus={handleToggleStatus}
            onDelete={handleDeleteTask}
            onRefresh={handleRefreshTasks}
            onEdit={openEditDrawer}
            onDownloadAttachment={handleDownloadAttachment}
            onDeleteAttachment={handleDeleteAttachment}
            onPreviewAttach={isPreviewMode ? handlePreviewAttach : undefined}
            emptyTitle={
              hasActiveFilter ? 'No matching tasks' : 'No tasks in this view'
            }
            emptyDescription={
              hasActiveFilter
                ? 'Try a different keyword or reset the active filters.'
                : 'Add a task to track your work, set priorities, and attach images or PDFs.'
            }
            onCreateFirstTask={!hasActiveFilter ? openCreateDrawer : undefined}
          />
        </section>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <nav
            aria-label="Task pagination"
            className="flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-white px-4 py-2.5"
          >
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 text-xs font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              <span>Previous</span>
            </button>
            <span className="font-mono text-xs tabular-nums text-[var(--color-ink-muted)]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 text-xs font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)] disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </nav>
        )}
      </div>

      {/* Create / Edit Task SlideOver */}
      <SlideOver
        open={drawerOpen}
        title={editingTask ? 'Edit Task' : 'New Task'}
        description={
          editingTask
            ? 'Update task details, status, priority, or manage attachments.'
            : 'Add a task to your workspace. You can attach files right after creating it.'
        }
        onClose={closeDrawer}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeDrawer}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[var(--color-border)] bg-white px-4 py-2 text-sm font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="task-drawer-form"
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)]"
            >
              {editingTask ? 'Save changes' : 'Create task'}
            </button>
          </div>
        }
      >
        <TaskForm
          key={editingTask?.id ?? 'new-task'}
          formId="task-drawer-form"
          initialTask={editingTask}
          onSubmit={handleSaveTask}
          onCancel={closeDrawer}
          onRefreshAttachments={handleRefreshTasks}
          onDownloadAttachment={handleDownloadAttachment}
          onDeleteAttachment={handleDeleteAttachment}
          onPreviewAttach={isPreviewMode ? handlePreviewAttach : undefined}
          hideActions
        />
      </SlideOver>
    </AppShell>
  );
}
