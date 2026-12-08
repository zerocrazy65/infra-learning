import { Link, useLocation } from 'react-router-dom';
import { BookMarked, CheckCircle2, Circle, Home } from 'lucide-react';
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
          className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition-colors duration-150 ${
            pathname === '/'
              ? 'bg-[var(--color-accent-soft)] font-semibold text-teal-900 ring-1 ring-[var(--color-accent-border)]'
              : 'text-slate-700 hover:bg-[var(--color-surface-subtle)] hover:text-slate-900'
          }`}
        >
          <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Roadmap Home</span>
        </Link>
        <Link
          to="/glossary"
          onClick={onNavigate}
          className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition-colors duration-150 ${
            pathname === '/glossary'
              ? 'bg-[var(--color-accent-soft)] font-semibold text-teal-900 ring-1 ring-[var(--color-accent-border)]'
              : 'text-slate-700 hover:bg-[var(--color-surface-subtle)] hover:text-slate-900'
          }`}
        >
          <BookMarked className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Glossary &amp; Cheat Sheet</span>
        </Link>
      </div>

      {modules.map((mod) => (
        <div key={mod.id} className="space-y-1.5">
          <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span className="font-mono text-teal-700">{mod.id.split('-')[0]}</span>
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
                        aria-label="Completed"
                      />
                    ) : (
                      <Circle
                        className={`mt-1 h-3 w-3 shrink-0 ${
                          active ? 'fill-teal-600 text-teal-600' : 'text-slate-300'
                        }`}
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
