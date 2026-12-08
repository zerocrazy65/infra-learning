import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Clock,
  Compass,
  Layers,
  Terminal,
} from 'lucide-react';
import { getAllChapters, getModules } from '../lib/content';
import { getChapterCompletion } from '../lib/progress';
import type { ProgressState } from '../types/playbook';
import { ProgressBar } from '../components/learning/ProgressBar';

interface HomePageProps {
  progress: ProgressState;
}

const DIFFICULTY_BADGE: Record<string, string> = {
  beginner: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  intermediate: 'bg-teal-50 text-teal-800 border-teal-200',
  advanced: 'bg-amber-50 text-amber-900 border-amber-200',
};

export function HomePage({ progress }: HomePageProps) {
  const chapters = getAllChapters();
  const modules = getModules();

  const totalChecklistItems = chapters.reduce(
    (sum, c) => sum + c.checklist.length,
    0
  );
  const completedChecklistItems = chapters.reduce(
    (sum, c) => sum + getChapterCompletion(progress, c).done,
    0
  );
  const completedChapters = chapters.filter(
    (c) => getChapterCompletion(progress, c).isComplete
  ).length;
  const totalMinutes = chapters.reduce((sum, c) => sum + c.estimatedMinutes, 0);

  const resumeChapter =
    chapters.find((c) => c.path === progress.lastVisitedPath) ?? chapters[0];

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <section className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs">
        <div className="h-1.5 w-full bg-gradient-to-r from-teal-700 via-teal-500 to-slate-800" />
        <div className="p-6 sm:p-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--color-accent-border)] bg-[var(--color-accent-soft)] px-3 py-1 text-xs font-semibold text-teal-900">
            <Compass className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Personal Build Playbook · 100% Free-Tier + *.katapat.dev</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl sm:leading-tight">
            Personal Task &amp; File Tracker — End-to-End Infra Playbook
          </h1>
          <p className="mt-3 max-w-[68ch] text-base leading-[1.8] text-slate-600">
            A hands-on 7-module, 20-chapter engineering field manual covering
            Express + Prisma, HttpOnly Cookie Auth, S3 Presigned URLs, Redis
            Cache-Aside, Multi-Stage Docker, Nginx Reverse Proxy, Neon/Upstash/R2,
            Vercel/Render deployment, GitHub Actions CI, and interview mastery.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5 sm:p-4">
            <div className="flex items-center gap-2.5">
              <Layers className="hidden h-4 w-4 shrink-0 text-teal-700 sm:block" aria-hidden="true" />
              <div>
                <div className="font-mono text-base font-bold text-slate-950 sm:text-lg">
                  7 / 20
                </div>
                <div className="text-xs text-slate-600">Modules / Chapters</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="hidden h-4 w-4 shrink-0 text-teal-700 sm:block" aria-hidden="true" />
              <div>
                <div className="font-mono text-base font-bold text-slate-950 sm:text-lg">
                  ~{Math.round(totalMinutes / 60)}h
                </div>
                <div className="text-xs text-slate-600">Guided Build Time</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Terminal className="hidden h-4 w-4 shrink-0 text-teal-700 sm:block" aria-hidden="true" />
              <div>
                <div className="font-mono text-base font-bold text-slate-950 sm:text-lg">
                  7 SVG
                </div>
                <div className="text-xs text-slate-600">System Diagrams</div>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <ProgressBar
              completed={completedChapters}
              total={chapters.length}
              label="Chapters completed"
            />
            <ProgressBar
              completed={completedChecklistItems}
              total={totalChecklistItems}
              label="Hands-on checklist items"
            />
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            {resumeChapter && (
              <Link
                to={resumeChapter.path}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-teal-800"
              >
                <span>
                  {progress.lastVisitedPath
                    ? 'Continue Reading'
                    : 'Start Chapter 00-01'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <Link
              to="/glossary"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-[var(--color-surface-subtle)]"
            >
              <BookMarked className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>Open Glossary &amp; Ports</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
            Curriculum Roadmap
          </h2>
          <span className="font-mono text-xs text-slate-500">
            Follow sequentially 00 → 06
          </span>
        </div>

        <div className="space-y-5">
          {modules.map((mod) => {
            const modDone = mod.chapters.filter(
              (c) => getChapterCompletion(progress, c).isComplete
            ).length;
            return (
              <div
                key={mod.id}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xs sm:p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                  <h3 className="flex items-center gap-2.5 text-base font-bold text-slate-950">
                    <span className="inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-lg bg-slate-900 px-2 font-mono text-xs font-semibold text-teal-300">
                      {mod.id.split('-')[0]}
                    </span>
                    <span>{mod.title}</span>
                  </h3>
                  <span className="font-mono text-xs text-slate-500">
                    {modDone}/{mod.chapters.length} done
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {mod.chapters.map((chapter) => {
                    const status = getChapterCompletion(progress, chapter);
                    return (
                      <Link
                        key={chapter.id}
                        to={chapter.path}
                        className="group flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)]/55 p-4 transition-all duration-150 hover:border-teal-400 hover:bg-[var(--color-accent-soft)]/60"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-teal-800">
                              {chapter.id}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold capitalize ${
                                  DIFFICULTY_BADGE[chapter.difficulty] ??
                                  'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                {chapter.difficulty}
                              </span>
                              {status.isComplete ? (
                                <CheckCircle2
                                  className="h-4 w-4 text-emerald-600"
                                  aria-label="Completed"
                                />
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500">
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  {chapter.estimatedMinutes}m
                                </span>
                              )}
                            </div>
                          </div>
                          <h4 className="mt-2 text-sm font-bold leading-snug text-slate-950 group-hover:text-teal-900">
                            {chapter.title}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {chapter.subtitle}
                          </p>
                        </div>

                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {chapter.tools.slice(0, 3).map((tool) => (
                            <span
                              key={tool}
                              className="rounded-md border border-[var(--color-border)] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
