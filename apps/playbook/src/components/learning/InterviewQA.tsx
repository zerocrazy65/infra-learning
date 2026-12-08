import { useState } from 'react';
import { ChevronDown, CircleHelp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export interface InterviewItem {
  question: string;
  answer: string;
}

interface InterviewQAProps {
  items: InterviewItem[];
}

export function InterviewQA({ items }: InterviewQAProps) {
  const [openIndices, setOpenIndices] = useState<Record<number, boolean>>({});

  function toggle(index: number) {
    setOpenIndices((prev) => ({ ...prev, [index]: !prev[index] }));
  }

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = Boolean(openIndices[idx]);
        return (
          <div
            key={idx}
            className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
          >
            <button
              type="button"
              onClick={() => toggle(idx)}
              aria-expanded={isOpen}
              className="flex min-h-[52px] w-full cursor-pointer items-start justify-between gap-3 px-4 py-4 text-left transition-colors duration-150 hover:bg-[var(--color-canvas)]"
            >
              <span className="flex items-start gap-2.5 text-sm font-semibold leading-relaxed text-slate-950">
                <CircleHelp
                  className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{item.question}</span>
              </span>
              <ChevronDown
                className={`motion-safe-transform mt-1 h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
                  isOpen ? 'rotate-180 text-teal-700' : ''
                }`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="border-t border-[var(--color-border)] bg-[var(--color-canvas)]/80 px-4 py-4 text-sm leading-[1.8] text-slate-700 [&_code]:break-words [&_code]:[overflow-wrap:anywhere] [&_code]:rounded [&_code]:border [&_code]:border-[var(--color-border)] [&_code]:bg-white [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-slate-900">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {item.answer}
                </ReactMarkdown>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
