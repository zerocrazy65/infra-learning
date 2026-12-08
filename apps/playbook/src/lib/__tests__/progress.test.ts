import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Chapter } from '../../types/playbook';
import {
  getChapterCompletion,
  loadProgress,
  saveProgress,
  toggleChecklistItem,
} from '../progress';

const sampleChapter: Chapter = {
  id: '01-01',
  module: '01-local-backend',
  moduleTitle: 'Local Backend',
  order: 4,
  title: 'Express Foundation',
  subtitle: 'Setup',
  estimatedMinutes: 30,
  difficulty: 'beginner',
  tools: ['Express'],
  checklist: ['Install deps', 'Add health route', 'Run tests'],
  slug: '01-express-typescript-foundation',
  path: '/chapter/01-local-backend/01-express-typescript-foundation',
  body: '',
  headings: [],
};

describe('progress persistence', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('falls back cleanly when localStorage contains malformed JSON', () => {
    window.localStorage.setItem(
      'infra-learning-playbook-progress-v1',
      '{broken-json'
    );
    expect(loadProgress()).toEqual({ checked: {}, lastVisitedPath: null });
  });

  it('falls back cleanly when localStorage throws SecurityError', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    expect(loadProgress()).toEqual({ checked: {}, lastVisitedPath: null });
  });

  it('toggles checklist items immutably and calculates completion accurately', () => {
    const initial = loadProgress();
    const s1 = toggleChecklistItem(initial, sampleChapter.id, 0, 3);
    expect(initial.checked[sampleChapter.id]).toBeUndefined();
    expect(getChapterCompletion(s1, sampleChapter)).toEqual({
      done: 1,
      total: 3,
      isComplete: false,
    });

    const s2 = toggleChecklistItem(s1, sampleChapter.id, 1, 3);
    const s3 = toggleChecklistItem(s2, sampleChapter.id, 2, 3);
    expect(getChapterCompletion(s3, sampleChapter)).toEqual({
      done: 3,
      total: 3,
      isComplete: true,
    });

    saveProgress(s3);
    expect(loadProgress().checked[sampleChapter.id]).toEqual([
      true,
      true,
      true,
    ]);
  });
});
