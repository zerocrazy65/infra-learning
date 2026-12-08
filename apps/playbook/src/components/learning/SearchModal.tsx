import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Search, X } from 'lucide-react';
import { searchChapters } from '../../lib/content';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const results = searchChapters(query);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 p-4 pt-16 backdrop-blur-xs sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search playbook chapters"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chapters, tools, Nginx, Presigned URL, Redis..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
          {results.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-slate-500">
              No chapters match "{query}".
            </li>
          ) : (
            results.map((chapter) => (
              <li key={chapter.id}>
                <button
                  type="button"
                  onClick={() => {
                    navigate(chapter.path);
                    onClose();
                  }}
                  className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-sky-50/70"
                >
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-sky-700">
                        {chapter.id}
                      </span>
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {chapter.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {chapter.subtitle}
                    </p>
                  </div>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
