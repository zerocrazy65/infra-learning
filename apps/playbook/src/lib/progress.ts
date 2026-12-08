import type { Chapter, ProgressState } from '../types/playbook';

export const PROGRESS_STORAGE_KEY = 'infra-learning-playbook-progress-v1';

const EMPTY_PROGRESS: ProgressState = {
  checked: {},
  lastVisitedPath: null,
};

function createEmptyProgress(): ProgressState {
  return { checked: {}, lastVisitedPath: null };
}

export function loadProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return createEmptyProgress();

    const record = parsed as Record<string, unknown>;
    const checked: Record<string, boolean[]> = {};
    if (record.checked && typeof record.checked === 'object') {
      for (const [key, val] of Object.entries(
        record.checked as Record<string, unknown>
      )) {
        if (Array.isArray(val)) {
          checked[key] = val.map((item) => Boolean(item));
        }
      }
    }

    const lastVisitedPath =
      typeof record.lastVisitedPath === 'string'
        ? record.lastVisitedPath
        : EMPTY_PROGRESS.lastVisitedPath;

    return { checked, lastVisitedPath };
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or SecurityError in restricted environments
  }
}

export function toggleChecklistItem(
  state: ProgressState,
  chapterId: string,
  index: number,
  total: number
): ProgressState {
  if (index < 0 || index >= total) return state;
  const existing = state.checked[chapterId] ?? [];
  const nextItems = Array.from({ length: total }, (_, i) =>
    Boolean(existing[i])
  );
  nextItems[index] = !nextItems[index];

  return {
    ...state,
    checked: {
      ...state.checked,
      [chapterId]: nextItems,
    },
  };
}

export function getChapterCompletion(
  state: ProgressState,
  chapter: Chapter
): { done: number; total: number; isComplete: boolean } {
  const total = chapter.checklist.length;
  if (total === 0) {
    return { done: 0, total: 0, isComplete: false };
  }
  const items = state.checked[chapter.id] ?? [];
  let done = 0;
  for (let i = 0; i < total; i++) {
    if (items[i]) done += 1;
  }
  return { done, total, isComplete: done === total };
}
