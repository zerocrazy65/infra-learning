import { useCallback, useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import {
  loadProgress,
  saveProgress,
  toggleChecklistItem,
} from './lib/progress';
import type { ProgressState } from './types/playbook';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { ChapterPage } from './pages/ChapterPage';
import { GlossaryPage } from './pages/GlossaryPage';

export function PlaybookRoutes() {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());

  const handleToggleChecklist = useCallback(
    (chapterId: string, index: number, total: number) => {
      setProgress((prev) => {
        const next = toggleChecklistItem(prev, chapterId, index, total);
        saveProgress(next);
        return next;
      });
    },
    []
  );

  const handleVisitChapter = useCallback((path: string) => {
    setProgress((prev) => {
      if (prev.lastVisitedPath === path) return prev;
      const next = { ...prev, lastVisitedPath: path };
      saveProgress(next);
      return next;
    });
  }, []);

  return (
    <AppShell progress={progress}>
      <Routes>
        <Route path="/" element={<HomePage progress={progress} />} />
        <Route
          path="/chapter/:module/:slug"
          element={
            <ChapterPage
              progress={progress}
              onToggleChecklist={handleToggleChecklist}
              onVisitChapter={handleVisitChapter}
            />
          }
        />
        <Route path="/glossary" element={<GlossaryPage />} />
        <Route
          path="*"
          element={
            <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <h1 className="text-xl font-bold text-slate-900">Page not found</h1>
              <p className="mt-2 text-sm text-slate-600">
                Return to the roadmap to pick a chapter.
              </p>
              <Link
                to="/"
                className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Back to Roadmap
              </Link>
            </div>
          }
        />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <PlaybookRoutes />
    </BrowserRouter>
  );
}

export default App;
