import { describe, expect, it } from 'vitest';
import { VALID_DIAGRAM_KEYS } from '../../types/playbook';
import {
  getAdjacentChapters,
  getAllChapters,
  getChapterByRoute,
  getModules,
  searchChapters,
} from '../content';

const REQUIRED_SECTIONS = [
  '## Why This Matters',
  '## Tools & Core Concepts',
  '## Step-by-Step Build Guide',
  '## Verification Checkpoint',
  '## Common Pitfalls & Troubleshooting',
  '## Interview Deep-Dive',
];

describe('playbook content integrity', () => {
  it('loads all 20 chapters across 7 ordered modules with unique IDs and sequential orders', () => {
    const chapters = getAllChapters();
    const modules = getModules();

    expect(chapters).toHaveLength(20);
    expect(modules).toHaveLength(7);

    const ids = new Set(chapters.map((c) => c.id));
    expect(ids.size).toBe(20);
    expect(chapters.map((c) => c.order)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1)
    );
  });

  it('enforces metadata completeness and the 6-section contract on every chapter', () => {
    const chapters = getAllChapters();
    for (const chapter of chapters) {
      expect(chapter.title.length, `${chapter.id} title`).toBeGreaterThan(3);
      expect(chapter.subtitle.length, `${chapter.id} subtitle`).toBeGreaterThan(5);
      expect(chapter.estimatedMinutes, `${chapter.id} minutes`).toBeGreaterThan(0);
      expect(chapter.tools.length, `${chapter.id} tools`).toBeGreaterThanOrEqual(1);
      expect(
        chapter.checklist.length,
        `${chapter.id} checklist`
      ).toBeGreaterThanOrEqual(3);

      for (const section of REQUIRED_SECTIONS) {
        expect(
          chapter.body.includes(section),
          `${chapter.id} missing section "${section}"`
        ).toBe(true);
      }
    }
  });

  it('uses every valid diagram key across the curriculum', () => {
    const used = new Set(
      getAllChapters()
        .map((c) => c.diagram)
        .filter((d): d is NonNullable<typeof d> => Boolean(d))
    );
    for (const key of VALID_DIAGRAM_KEYS) {
      expect(used.has(key), `diagram "${key}" should be referenced`).toBe(true);
    }
  });

  it('supports route lookup, adjacent navigation, and keyword search', () => {
    const authChapter = getChapterByRoute(
      '01-local-backend',
      '03-jwt-authentication'
    );
    expect(authChapter?.id).toBe('01-03');

    const { prev, next } = getAdjacentChapters('01-03');
    expect(prev?.id).toBe('01-02');
    expect(next?.id).toBe('01-04');

    expect(
      searchChapters('presigned').some((c) => c.id === '03-01')
    ).toBe(true);
    expect(
      searchChapters('HttpOnly').some((c) => c.id === '01-03')
    ).toBe(true);
  });
});
