import { useState } from 'react';
import { ChevronDown, MessageSquareQuote } from 'lucide-react';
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
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
          >
            <button
              type="button"
              onClick={() => toggle(idx)}
              aria-expanded={isOpen}
              className="flex min-h-[48px] w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50"
            >
              <span className="flex items-start gap-2.5 text-sm font-semibold text-slate-900">
                <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                <span>{item.question}</span>
              </span>
              <ChevronDown
                className={`mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                  isOpen ? 'rotate-180 text-sky-600' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 text-sm leading-relaxed text-slate-700 [&_code]:rounded [&_code]:bg-slate-200/70 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs">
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
