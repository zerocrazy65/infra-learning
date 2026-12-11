import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface SlideOverProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Reusable accessible right-docked SlideOver drawer.
 * Supports Escape key dismiss, backdrop click dismiss, and body scroll lock.
 */
export function SlideOver({
  open,
  title,
  description,
  onClose,
  children,
  footer,
}: SlideOverProps) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="slideover-title"
      aria-describedby={description ? 'slideover-description' : undefined}
    >
      {/* Backdrop */}
      <div
        className="animate-fade-in fixed inset-0 bg-slate-950/30 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Right-docked slide-over panel */}
      <div className="animate-slide-in-right relative z-10 flex h-dvh w-full max-w-[92vw] flex-col border-l border-[var(--color-border)] bg-white shadow-2xl sm:max-w-md">
        {/* Sticky header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="slideover-title"
              className="text-base font-semibold text-[var(--color-ink)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id="slideover-description"
                className="mt-0.5 text-xs text-[var(--color-ink-muted)]"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="-mr-1.5 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

        {/* Optional sticky footer */}
        {footer && (
          <div className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-5 py-3.5 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
