import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { WORKSPACE_NAV_GROUPS, type NavGroup } from '../../config/navigation';

interface AppShellProps {
  /** Optional extra nav groups or overrides for future sections */
  navGroups?: NavGroup[];
  /** Optional desktop center/left slot in top bar (e.g., global search) */
  topBarSearch?: ReactNode;
  /** Optional right-side primary action button in top bar */
  topBarAction?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  navGroups = WORKSPACE_NAV_GROUPS,
  topBarSearch,
  topBarAction,
  children,
}: AppShellProps) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const firstName = (user?.name || 'Developer').split(' ')[0];
  const userInitial = firstName.charAt(0).toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-[var(--color-border)] px-5">
        <span className="font-brand text-[26px] leading-none tracking-tight text-[var(--color-ink)]">
          Taskly
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)] lg:hidden"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Scalable navigation groups */}
      <nav
        className="flex-1 space-y-6 overflow-y-auto px-3 py-4"
        aria-label="Primary navigation"
      >
        {navGroups.map((group, idx) => (
          <div
            key={group.id}
            className={
              idx > 0 ? 'border-t border-[var(--color-border)] pt-5' : undefined
            }
          >
            {group.label && (
              <p className="mb-2 px-3 text-xs font-semibold text-[var(--color-ink-muted)]">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                            : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className="flex items-center gap-2.5">
                            <Icon
                              className={`h-4 w-4 ${
                                isActive
                                  ? 'text-[var(--color-accent)]'
                                  : 'text-[var(--color-ink-muted)]'
                              }`}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <span>{item.label}</span>
                          </span>
                          {item.badge !== undefined && (
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                                isActive
                                  ? 'bg-white text-[var(--color-accent)]'
                                  : 'bg-[var(--color-surface-subtle)] text-[var(--color-ink-muted)]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Account footer */}
      <div className="border-t border-[var(--color-border)] p-3">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-xs font-semibold text-[var(--color-accent)]">
            {userInitial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[var(--color-ink)]">
              {user?.name ?? 'User'}
            </p>
            <p className="truncate text-[11px] text-[var(--color-ink-muted)]">
              {user?.email ?? ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-1 flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[var(--color-canvas)] lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[var(--color-border)] bg-white lg:sticky lg:top-0 lg:block lg:h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over navigation drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="animate-fade-in fixed inset-0 bg-slate-950/30 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="animate-slide-in-left fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-[var(--color-border)] bg-white shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main workspace column */}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[var(--color-border)] bg-white/90 px-4 backdrop-blur-md lg:h-16 lg:px-8">
          {/* Mobile menu button + brand */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="-ml-2 inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface-subtle)]"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <span className="font-brand text-2xl leading-none text-[var(--color-ink)]">
              Taskly
            </span>
          </div>

          {/* Desktop search slot */}
          <div className="hidden min-w-0 flex-1 lg:block">{topBarSearch}</div>

          {/* Right primary action */}
          <div className="flex shrink-0 items-center gap-2.5">
            {topBarAction}
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
