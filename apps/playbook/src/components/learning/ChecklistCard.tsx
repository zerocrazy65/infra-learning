import { CheckCircle2, ListChecks } from 'lucide-react';

interface ChecklistCardProps {
  items: string[];
  checked: boolean[];
  onToggle: (index: number) => void;
}

export function ChecklistCard({ items, checked, onToggle }: ChecklistCardProps) {
  const doneCount = items.filter((_, i) => Boolean(checked[i])).length;
  const allDone = items.length > 0 && doneCount === items.length;

  return (
    <section
      aria-label="เช็กลิสต์ความคืบหน้าของบทเรียน"
      className="my-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3.5">
        <div className="flex items-center gap-2.5">
          {allDone ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <ListChecks className="h-5 w-5 text-teal-700" strokeWidth={1.75} aria-hidden="true" />
          )}
          <h2 className="text-base font-bold text-slate-950">
            เช็กลิสต์ลงมือทำจริง (Hands-On Checklist)
          </h2>
        </div>
        <span
          aria-live="polite"
          className={`rounded-full px-3 py-0.5 font-mono text-xs font-semibold tabular-nums ${
            allDone
              ? 'bg-emerald-100 text-emerald-900'
              : 'bg-[var(--color-surface-subtle)] text-slate-700'
          }`}
        >
          ทำแล้ว {doneCount} / {items.length}
        </span>
      </div>

      <ul className="space-y-2">
        {items.map((item, idx) => {
          const isChecked = Boolean(checked[idx]);
          return (
            <li key={idx}>
              <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-lg border border-[var(--color-border)]/80 bg-[var(--color-canvas)]/55 px-3.5 py-3 transition-colors duration-150 hover:border-teal-400 hover:bg-[var(--color-accent-soft)]/40">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggle(idx)}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-400 accent-teal-700"
                />
                <span
                  className={`text-sm leading-[1.7] ${
                    isChecked
                      ? 'text-slate-400 line-through'
                      : 'text-slate-800'
                  }`}
                >
                  {item}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
