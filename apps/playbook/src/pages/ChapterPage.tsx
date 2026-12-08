import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, Wrench } from 'lucide-react';
import { getAdjacentChapters, getChapterByRoute } from '../lib/content';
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
      window.scrollTo({ top: 0 });
    }
  }, [chapter, onVisitChapter]);

  if (!chapter) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Chapter not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The requested chapter route does not exist in this playbook.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Roadmap
        </Link>
      </div>
    );
  }

  const { prev, next } = getAdjacentChapters(chapter.id);
  const checked = progress.checked[chapter.id] ?? [];

  return (
    <div className="mx-auto flex max-w-5xl gap-10">
      <article className="min-w-0 max-w-3xl flex-1">
        <header className="mb-8 border-b border-slate-200 pb-6">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-700">
            <span className="font-mono">{chapter.id}</span>
            <span>·</span>
            <span>{chapter.moduleTitle}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              {chapter.estimatedMinutes} min
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {chapter.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            {chapter.subtitle}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <Wrench className="mr-1 h-3.5 w-3.5 text-slate-400" />
            {chapter.tools.map((tool) => (
              <span
                key={tool}
                className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700"
              >
                {tool}
              </span>
            ))}
          </div>
        </header>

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
          className="mt-10 grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2"
        >
          {prev ? (
            <Link
              to={prev.path}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:border-sky-300 hover:bg-sky-50/40"
            >
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <ArrowLeft className="h-3.5 w-3.5" />
                Previous
              </span>
              <span className="mt-1 text-sm font-bold text-slate-900">
                {prev.id} · {prev.title}
              </span>
            </Link>
          ) : (
            <div />
          )}

          {next && (
            <Link
              to={next.path}
              className="flex flex-col items-end rounded-xl border border-slate-200 bg-white p-4 text-right transition hover:border-sky-300 hover:bg-sky-50/40"
            >
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <span className="mt-1 text-sm font-bold text-slate-900">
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
