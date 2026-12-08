import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, Clock, List, Wrench } from 'lucide-react';
import { getAdjacentChapters, getChapterByRoute } from '../lib/content';
import { setPageMeta } from '../lib/seo';
import type { ProgressState } from '../types/playbook';
import { DiagramRegistry } from '../components/diagrams/DiagramRegistry';
import { MarkdownRenderer } from '../components/markdown/MarkdownRenderer';
import { ChecklistCard } from '../components/learning/ChecklistCard';
import { TableOfContents } from '../components/layout/TableOfContents';

interface ChapterPageProps {
  progress: ProgressState;
  onToggleChecklist: (chapterId: string, index: number, total: number) => void;
  onVisitChapter: (path: string) => void;
}

export function ChapterPage({
  progress,
  onToggleChecklist,
  onVisitChapter,
}: ChapterPageProps) {
  const { module: moduleId = '', slug = '' } = useParams();
  const chapter = getChapterByRoute(moduleId, slug);

  useEffect(() => {
    if (chapter) {
      onVisitChapter(chapter.path);
      setPageMeta({
        title: `${chapter.id} ${chapter.title} — Infra-Learning Playbook`,
        description: chapter.subtitle,
      });
      window.scrollTo({ top: 0 });
    } else {
      setPageMeta({
        title: 'ไม่พบบทเรียน — Infra-Learning Playbook',
        description: 'ไม่พบเส้นทางบทเรียนที่ต้องการในคู่มือ Infra-Learning Playbook',
      });
    }
  }, [chapter, onVisitChapter]);

  if (!chapter) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
        <h1 className="text-xl font-bold text-slate-950">ไม่พบบทเรียนที่ต้องการ</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          เส้นทางบทเรียนนี้ไม่มีอยู่ในคู่มือ ลองกลับไปเลือกจากหน้า Roadmap หลัก
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>กลับไปหน้า Roadmap</span>
        </Link>
      </div>
    );
  }

  const { prev, next } = getAdjacentChapters(chapter.id);
  const checked = progress.checked[chapter.id] ?? [];

  return (
    <div className="mx-auto flex max-w-5xl gap-10">
      <article className="min-w-0 max-w-[72ch] flex-1">
        <header className="mb-8 border-b border-[var(--color-border)] pb-6">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono tabular-nums text-teal-300">
              {chapter.id}
            </span>
            <span className="text-teal-800">{chapter.moduleTitle}</span>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-600">
              <Clock className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
              {chapter.estimatedMinutes} นาที
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-[-0.025em] text-slate-950 sm:text-3xl sm:leading-tight">
            {chapter.title}
          </h1>
          <p className="mt-2.5 text-base leading-[1.75] text-slate-600">
            {chapter.subtitle}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-1.5">
            <Wrench className="mr-1 h-3.5 w-3.5 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
            {chapter.tools.map((tool) => (
              <span
                key={tool}
                className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-0.5 font-mono text-xs font-medium text-slate-700"
              >
                {tool}
              </span>
            ))}
          </div>
        </header>

        {chapter.headings.length > 0 && (
          <details className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] xl:hidden">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-slate-900">
              <span className="inline-flex items-center gap-2">
                <List className="h-4 w-4 text-teal-700" strokeWidth={1.75} aria-hidden="true" />
                <span>สารบัญในบทนี้</span>
              </span>
              <ChevronDown className="h-4 w-4 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
            </summary>
            <ul className="space-y-1 border-t border-[var(--color-border)] px-4 py-3 text-xs">
              {chapter.headings.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className={`block py-1 text-slate-600 hover:text-teal-800 ${
                      h.level === 3 ? 'pl-4' : 'font-medium text-slate-800'
                    }`}
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}

        {chapter.diagram && <DiagramRegistry diagram={chapter.diagram} />}

        <MarkdownRenderer content={chapter.body} />

        <ChecklistCard
          items={chapter.checklist}
          checked={checked}
          onToggle={(idx) =>
            onToggleChecklist(chapter.id, idx, chapter.checklist.length)
          }
        />

        <nav
          aria-label="Chapter pagination"
          className="mt-10 grid gap-3 border-t border-[var(--color-border)] pt-6 sm:grid-cols-2"
        >
          {prev ? (
            <Link
              to={prev.path}
              className="group flex min-h-[76px] flex-col justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-colors duration-150 hover:border-teal-500 hover:bg-[var(--color-accent-soft)]/50"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <ArrowLeft
                  className="motion-safe-transform h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>บทก่อนหน้า</span>
              </span>
              <span className="mt-1 text-sm font-bold text-slate-950 group-hover:text-teal-900">
                {prev.id} · {prev.title}
              </span>
            </Link>
          ) : (
            <div />
          )}

          {next && (
            <Link
              to={next.path}
              className="group flex min-h-[76px] flex-col items-end justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-right transition-colors duration-150 hover:border-teal-500 hover:bg-[var(--color-accent-soft)]/50"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <span>บทถัดไป</span>
                <ArrowRight
                  className="motion-safe-transform h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <span className="mt-1 text-sm font-bold text-slate-950 group-hover:text-teal-900">
                {next.id} · {next.title}
              </span>
            </Link>
          )}
        </nav>
      </article>

      <TableOfContents headings={chapter.headings} />
    </div>
  );
}
