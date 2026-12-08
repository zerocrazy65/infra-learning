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
          className={`flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 font-medium transition ${
            pathname === '/'
              ? 'bg-sky-50 text-sky-800'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Roadmap Home</span>
        </Link>
        <Link
          to="/glossary"
          onClick={onNavigate}
          className={`flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 font-medium transition ${
            pathname === '/glossary'
              ? 'bg-sky-50 text-sky-800'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <BookMarked className="h-4 w-4 shrink-0" />
          <span>Glossary &amp; Cheat Sheet</span>
        </Link>
      </div>

      {modules.map((mod) => (
        <div key={mod.id} className="space-y-1.5">
          <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {mod.id.split('-')[0]} · {mod.title}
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
                    className={`flex min-h-[38px] items-start gap-2 rounded-lg px-3 py-2 transition ${
                      active
                        ? 'bg-sky-50 font-semibold text-sky-900'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {isComplete ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          active ? 'text-sky-600' : 'text-slate-300'
                        }`}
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
