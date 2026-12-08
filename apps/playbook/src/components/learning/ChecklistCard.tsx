import { CheckCircle2, ClipboardCheck } from 'lucide-react';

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
      aria-label="Chapter completion checklist"
      className="my-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {allDone ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <ClipboardCheck className="h-5 w-5 text-sky-600" />
          )}
          <h2 className="text-base font-bold text-slate-900">
            Hands-On Build Checklist
          </h2>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            allDone
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          {doneCount} / {items.length} done
        </span>
      </div>

      <ul className="space-y-2.5">
        {items.map((item, idx) => {
          const isChecked = Boolean(checked[idx]);
          return (
            <li key={idx}>
              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-slate-100 px-3 py-2.5 transition hover:border-slate-200 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggle(idx)}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span
                  className={`text-sm leading-relaxed ${
                    isChecked ? 'text-slate-400 line-through' : 'text-slate-800'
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
