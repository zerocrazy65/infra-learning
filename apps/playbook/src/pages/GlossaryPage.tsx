import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { GLOSSARY_ENTRIES } from '../data/glossary';
import type { GlossaryEntry } from '../types/playbook';

const CATEGORIES: Array<{ id: 'all' | GlossaryEntry['category']; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'tool', label: 'Tools' },
  { id: 'port', label: 'Ports' },
  { id: 'env', label: 'Env Vars' },
  { id: 'command', label: 'CLI Commands' },
];

export function GlossaryPage() {
  const [category, setCategory] = useState<'all' | GlossaryEntry['category']>('all');

  const filtered =
    category === 'all'
      ? GLOSSARY_ENTRIES
      : GLOSSARY_ENTRIES.filter((entry) => entry.category === category);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Glossary &amp; Quick Reference
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Fast lookup for every tool, port, environment variable, and Docker/Prisma
          command used in Personal Task &amp; File Tracker.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              category === tab.id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4">
        {filtered.map((entry) => (
          <div
            key={entry.term}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-mono text-sm font-bold text-slate-900">
                {entry.term}
              </h2>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                {entry.category}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {entry.summary}
            </p>
            {entry.example && (
              <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 font-mono text-xs text-sky-300">
                <code>{entry.example}</code>
              </pre>
            )}
            <Link
              to={entry.chapterPath}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900"
            >
              <span>Read full chapter</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
