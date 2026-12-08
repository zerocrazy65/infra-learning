import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookMarked, Layers, Menu, Search } from 'lucide-react';
import type { ProgressState } from '../../types/playbook';
import { MobileDrawer } from './MobileDrawer';
import { SidebarNav } from './SidebarNav';
import { SearchModal } from '../learning/SearchModal';

interface AppShellProps {
  progress: ProgressState;
  children: ReactNode;
}

export function AppShell({ progress, children }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-dvh bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        ข้ามไปที่เนื้อหาหลัก
      </a>

      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-700 transition-colors duration-150 hover:bg-[var(--color-surface-subtle)] lg:hidden"
              aria-label="เปิดเมนูบทเรียน"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <Link
              to="/"
              className="flex min-w-0 items-center gap-2.5 rounded-lg py-1 font-bold tracking-tight text-slate-950"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-teal-400">
                <Layers className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="truncate text-sm sm:text-base">
                Infra-Learning Playbook
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/glossary"
              className={`hidden min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors duration-150 sm:inline-flex ${
                pathname === '/glossary'
                  ? 'bg-[var(--color-accent-soft)] text-teal-900 ring-1 ring-[var(--color-accent-border)]'
                  : 'text-slate-600 hover:bg-[var(--color-surface-subtle)] hover:text-slate-950'
              }`}
            >
              <BookMarked className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>คำศัพท์ &amp; พอร์ต</span>
            </Link>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-subtle)] sm:min-h-[40px] sm:px-3.5 sm:text-sm"
              aria-label="ค้นหาบทเรียน"
            >
              <Search className="h-4 w-4 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">ค้นหาบทเรียน...</span>
              <kbd className="hidden rounded border border-[var(--color-border-strong)] bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-500 sm:inline">
                ⌘K
              </kbd>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-72 shrink-0 overflow-y-auto border-r border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-6 lg:block">
          <SidebarNav progress={progress} />
        </aside>

        <main
          id="main-content"
          className="min-w-0 flex-1 px-4 py-7 sm:px-8 sm:py-10 lg:px-12"
        >
          {children}
        </main>
      </div>

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        progress={progress}
      />
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
