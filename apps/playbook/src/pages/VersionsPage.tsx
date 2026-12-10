import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Cloud,
  Container,
  Cpu,
  LayoutGrid,
  Monitor,
  Search,
  Server,
} from 'lucide-react';
import { STACK_VERSIONS } from '../data/versions';
import { setPageMeta } from '../lib/seo';
import type { VersionCategory } from '../types/playbook';

const CATEGORIES: Array<{
  id: 'all' | VersionCategory;
  label: string;
  Icon: typeof LayoutGrid;
}> = [
  { id: 'all', label: 'ทั้งหมด', Icon: LayoutGrid },
  { id: 'runtime', label: 'Runtime & Core', Icon: Cpu },
  { id: 'backend', label: 'Backend', Icon: Server },
  { id: 'frontend', label: 'Frontend', Icon: Monitor },
  { id: 'docker', label: 'Docker & Infra', Icon: Container },
  { id: 'cloud-ci', label: 'Cloud & CI/CD', Icon: Cloud },
];

const CATEGORY_LABEL: Record<VersionCategory, string> = {
  runtime: 'Runtime & Core',
  backend: 'Backend',
  frontend: 'Frontend',
  docker: 'Docker & Infra',
  'cloud-ci': 'Cloud & CI/CD',
};

export function VersionsPage() {
  const [category, setCategory] = useState<'all' | VersionCategory>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setPageMeta({
      title: 'เวอร์ชันแพ็กเกจ & Tech Stack ที่เสถียร — Infra-Learning Playbook',
      description:
        'ตารางรวมเวอร์ชัน Node.js, Prisma 7, Express 5, Zod 4, React 19, Docker Images และ Cloud Services ที่ใช้งานจริงครบทุกโมดูล',
    });
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = STACK_VERSIONS.filter((item) => {
    const matchCategory = category === 'all' || item.category === category;
    if (!matchCategory) return false;
    if (!normalizedQuery) return true;
    return [item.name, item.version, item.role, item.notes ?? '', ...item.modules]
      .join(' ')
      .toLowerCase()
      .includes(normalizedQuery);
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="border-b border-[var(--color-border)] pb-6">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-slate-950 sm:text-3xl">
          เวอร์ชันแพ็กเกจ &amp; Tech Stack (Verified Versions)
        </h1>
        <p className="mt-2 max-w-[65ch] text-base leading-[1.8] text-slate-600">
          รวมเวอร์ชันที่เสถียรและทดสอบแล้วว่าทำงานร่วมกันได้จริงครบทุกโมดูล (00–06)
          พร้อมหมายเหตุจุดที่เปลี่ยนในเวอร์ชันล่าสุด เช่น Prisma 7, Zod 4 และ Express 5
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="กรองหมวดหมู่เวอร์ชัน"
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

        <label className="relative block sm:w-64">
          <span className="sr-only">ค้นหาแพ็กเกจหรือเวอร์ชัน</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหา prisma, zod, docker..."
            className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pl-9 pr-3 text-sm text-slate-950 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-slate-500">
          ไม่พบรายการที่ตรงกับ &quot;{query}&quot;
        </div>
      ) : (
        <div className="grid gap-3.5">
          {filtered.map((item) => (
            <article
              key={item.name}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-mono text-sm font-semibold text-slate-950 sm:text-base">
                    {item.name}
                  </h2>
                  <span className="rounded-md bg-teal-50 px-2 py-0.5 font-mono text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
                    {item.version}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-[var(--color-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {CATEGORY_LABEL[item.category]}
                  </span>
                  {item.modules.map((mod) => (
                    <span
                      key={mod}
                      className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600"
                    >
                      M{mod}
                    </span>
                  ))}
                </div>
              </div>

              <p className="mt-2 text-sm leading-[1.75] text-slate-700">{item.role}</p>

              {item.notes ? (
                <p className="mt-2.5 rounded-lg bg-[var(--color-surface-subtle)] px-3 py-2 text-xs leading-[1.7] text-slate-600">
                  <span className="font-semibold text-slate-800">หมายเหตุ: </span>
                  {item.notes}
                </p>
              ) : null}

              <div className="mt-3">
                <Link
                  to={item.chapterPath}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
                >
                  <span>เปิดบทเรียนที่เกี่ยวข้อง</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
