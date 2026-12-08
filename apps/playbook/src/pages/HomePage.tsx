import { Link } from 'react-router-dom';
import { ArrowRight, BookMarked, CheckCircle2, Clock, Compass } from 'lucide-react';
import { getAllChapters, getModules } from '../lib/content';
import { getChapterCompletion } from '../lib/progress';
import type { ProgressState } from '../types/playbook';
import { ProgressBar } from '../components/learning/ProgressBar';

interface HomePageProps {
  progress: ProgressState;
}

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

  const resumeChapter =
    chapters.find((c) => c.path === progress.lastVisitedPath) ?? chapters[0];

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
          <Compass className="h-3.5 w-3.5" />
          Personal Build Playbook · 100% Free-Tier + *.katapat.dev
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Personal Task &amp; File Tracker — End-to-End Infra Playbook
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          A complete 7-module, 20-chapter hands-on engineering handbook covering
          Express + Prisma, HttpOnly Cookie Auth, S3 Presigned URLs, Redis
          Cache-Aside, Multi-Stage Docker, Nginx Reverse Proxy, Neon/Upstash/R2,
          Vercel/Render deployment, GitHub Actions CI, and interview mastery.
        </p>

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

        <div className="mt-6 flex flex-wrap gap-3">
          {resumeChapter && (
            <Link
              to={resumeChapter.path}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <span>
                {progress.lastVisitedPath ? 'Continue Reading' : 'Start Chapter 00-01'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <Link
            to="/glossary"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <BookMarked className="h-4 w-4" />
            <span>Open Glossary &amp; Ports</span>
          </Link>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
          Curriculum Roadmap (7 Modules · 20 Chapters)
        </h2>

        <div className="space-y-5">
          {modules.map((mod) => (
            <div
              key={mod.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  <span className="mr-2 font-mono text-xs font-semibold text-sky-700">
                    {mod.id.split('-')[0]}
                  </span>
                  {mod.title}
                </h3>
                <span className="text-xs text-slate-500">
                  {mod.chapters.length} chapters
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {mod.chapters.map((chapter) => {
                  const status = getChapterCompletion(progress, chapter);
                  return (
                    <Link
                      key={chapter.id}
                      to={chapter.path}
                      className="group flex flex-col justify-between rounded-xl border border-slate-200/80 p-4 transition hover:border-sky-300 hover:bg-sky-50/40"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-sky-700">
                            {chapter.id}
                          </span>
                          {status.isComplete ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                              <Clock className="h-3 w-3" />
                              {chapter.estimatedMinutes}m
                            </span>
                          )}
                        </div>
                        <h4 className="mt-1.5 text-sm font-bold text-slate-900 group-hover:text-sky-900">
                          {chapter.title}
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          {chapter.subtitle}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {chapter.tools.slice(0, 3).map((tool) => (
                          <span
                            key={tool}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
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
          ))}
        </div>
      </section>
    </div>
  );
}
