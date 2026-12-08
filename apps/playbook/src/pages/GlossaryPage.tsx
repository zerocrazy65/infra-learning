import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  KeyRound,
  LayoutGrid,
  Plug,
  Terminal,
  Wrench,
} from 'lucide-react';
import { GLOSSARY_ENTRIES } from '../data/glossary';
import type { GlossaryEntry } from '../types/playbook';

const CATEGORIES: Array<{
  id: 'all' | GlossaryEntry['category'];
  label: string;
  Icon: typeof LayoutGrid;
}> = [
  { id: 'all', label: 'ทั้งหมด', Icon: LayoutGrid },
  { id: 'tool', label: 'เครื่องมือ', Icon: Wrench },
  { id: 'port', label: 'พอร์ต (Ports)', Icon: Plug },
  { id: 'env', label: 'ตัวแปร Env', Icon: KeyRound },
  { id: 'command', label: 'คำสั่ง CLI', Icon: Terminal },
];

const CATEGORY_LABEL: Record<GlossaryEntry['category'], string> = {
  tool: 'เครื่องมือ',
  port: 'พอร์ต',
  env: 'ตัวแปร Env',
  command: 'คำสั่ง CLI',
};

export function GlossaryPage() {
  const [category, setCategory] = useState<'all' | GlossaryEntry['category']>('all');

  const filtered =
    category === 'all'
      ? GLOSSARY_ENTRIES
      : GLOSSARY_ENTRIES.filter((entry) => entry.category === category);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="border-b border-[var(--color-border)] pb-6">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-slate-950 sm:text-3xl">
          คลังคำศัพท์ พอร์ต และคำสั่งอ้างอิงด่วน (Glossary)
        </h1>
        <p className="mt-2 max-w-[65ch] text-base leading-[1.8] text-slate-600">
          สรุปเครื่องมือ, เลขพอร์ตในเครื่อง, Environment Variables และคำสั่ง
          Docker/Prisma ที่ใช้จริงตลอดโปรเจกต์ Personal Task &amp; File Tracker
        </p>
      </header>

      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="กรองหมวดหมู่คำศัพท์"
      >
        {CATEGORIES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={category === id}
            onClick={() => setCategory(id)}
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors duration-150 sm:text-sm ${
              category === id
                ? 'bg-teal-700 text-white'
                : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-slate-700 hover:bg-[var(--color-surface-subtle)]'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-3.5">
        {filtered.map((entry) => (
          <article
            key={entry.term}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-mono text-sm font-bold text-slate-950 sm:text-base">
                {entry.term}
              </h2>
              <span className="rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                {CATEGORY_LABEL[entry.category]}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-[1.82] text-slate-700">
              {entry.summary}
            </p>
            {entry.example && (
              <div className="mt-3 overflow-x-auto rounded-lg bg-[var(--color-code-bg)] px-3.5 py-2.5">
                <pre className="font-mono text-xs text-teal-300">
                  <code>{entry.example}</code>
                </pre>
              </div>
            )}
            <Link
              to={entry.chapterPath}
              className="mt-3.5 inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-teal-800 underline decoration-teal-300 underline-offset-2 hover:text-teal-950"
            >
              <span>อ่านบทเรียนฉบับเต็ม</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
