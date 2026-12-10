import { Link, useLocation } from 'react-router-dom';
import { BookMarked, CheckCircle2, Circle, Home, Layers } from 'lucide-react';
import { getModules } from '../../lib/content';
import { getChapterCompletion } from '../../lib/progress';
import type { ProgressState } from '../../types/playbook';

interface SidebarNavProps {
  progress: ProgressState;
  onNavigate?: () => void;
}

export function SidebarNav({ progress, onNavigate }: SidebarNavProps) {
  const { pathname } = useLocation();
  const modules = getModules();

  return (
    <nav aria-label="Playbook navigation" className="space-y-6 text-sm">
      <div className="space-y-1">
        <Link
          to="/"
          onClick={onNavigate}
          aria-current={pathname === '/' ? 'page' : undefined}
          className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition-colors duration-150 ${
            pathname === '/'
              ? 'bg-[var(--color-accent-soft)] font-semibold text-teal-900 ring-1 ring-[var(--color-accent-border)]'
              : 'text-slate-700 hover:bg-[var(--color-surface-subtle)] hover:text-slate-950'
          }`}
        >
          <Home className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>หน้าแรก Roadmap</span>
        </Link>
        <Link
          to="/glossary"
          onClick={onNavigate}
          aria-current={pathname === '/glossary' ? 'page' : undefined}
          className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition-colors duration-150 ${
            pathname === '/glossary'
              ? 'bg-[var(--color-accent-soft)] font-semibold text-teal-900 ring-1 ring-[var(--color-accent-border)]'
              : 'text-slate-700 hover:bg-[var(--color-surface-subtle)] hover:text-slate-950'
          }`}
        >
          <BookMarked className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>คำศัพท์ พอร์ต &amp; คำสั่ง</span>
        </Link>
        <Link
          to="/versions"
          onClick={onNavigate}
          aria-current={pathname === '/versions' ? 'page' : undefined}
          className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition-colors duration-150 ${
            pathname === '/versions'
              ? 'bg-[var(--color-accent-soft)] font-semibold text-teal-900 ring-1 ring-[var(--color-accent-border)]'
              : 'text-slate-700 hover:bg-[var(--color-surface-subtle)] hover:text-slate-950'
          }`}
        >
          <Layers className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>เวอร์ชัน &amp; Tech Stack</span>
        </Link>
      </div>

      {modules.map((mod) => (
        <div key={mod.id} className="space-y-1.5">
          <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span className="font-mono tabular-nums text-teal-700">
              {mod.id.split('-')[0]}
            </span>
            <span className="mx-1.5 text-slate-300">/</span>
            <span>{mod.title}</span>
          </div>
          <ul className="space-y-0.5">
            {mod.chapters.map((chapter) => {
              const active = pathname === chapter.path;
              const { isComplete } = getChapterCompletion(progress, chapter);
              return (
                <li key={chapter.id}>
                  <Link
                    to={chapter.path}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[42px] items-start gap-2.5 rounded-xl px-3 py-2 transition-colors duration-150 ${
                      active
                        ? 'bg-[var(--color-accent-soft)] font-semibold text-teal-950 ring-1 ring-[var(--color-accent-border)]'
                        : 'text-slate-600 hover:bg-[var(--color-surface-subtle)] hover:text-slate-950'
                    }`}
                  >
                    {isComplete ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        strokeWidth={1.75}
                        aria-label="Completed"
                      />
                    ) : (
                      <Circle
                        className={`mt-1 h-3.5 w-3.5 shrink-0 ${
                          active ? 'text-teal-700' : 'text-slate-300'
                        }`}
                        strokeWidth={active ? 2.5 : 1.75}
                        aria-hidden="true"
                      />
                    )}
                    <span className="leading-snug">{chapter.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
