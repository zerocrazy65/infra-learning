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
  '## ทำไมเรื่องนี้ถึงสำคัญ',
  '## เครื่องมือและแนวคิดหลัก',
  '## ขั้นตอนการลงมือสร้าง',
  '## จุดตรวจสอบก่อนไปต่อ',
  '## ปัญหาที่พบบ่อยและวิธีแก้',
  '## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)',
];

const THAI_REGEX = /[\u0E00-\u0E7F]/;

describe('playbook content integrity (Thai localized)', () => {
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

  it('enforces metadata completeness, Thai prose, and the 6-section contract on every chapter', () => {
    const chapters = getAllChapters();
    for (const chapter of chapters) {
      expect(chapter.title.length, `${chapter.id} title`).toBeGreaterThan(3);
      expect(THAI_REGEX.test(chapter.title), `${chapter.id} title Thai`).toBe(true);
      expect(THAI_REGEX.test(chapter.subtitle), `${chapter.id} subtitle Thai`).toBe(true);
      expect(THAI_REGEX.test(chapter.body), `${chapter.id} body Thai`).toBe(true);
      expect(chapter.estimatedMinutes, `${chapter.id} minutes`).toBeGreaterThan(0);
      expect(chapter.tools.length, `${chapter.id} tools`).toBeGreaterThanOrEqual(1);
      expect(
        chapter.checklist.length,
        `${chapter.id} checklist`
      ).toBeGreaterThanOrEqual(3);
      expect(
        chapter.checklist.every((item) => THAI_REGEX.test(item)),
        `${chapter.id} checklist Thai`
      ).toBe(true);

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

  it('supports route lookup, adjacent navigation, and bilingual EN/TH keyword search', () => {
    const authChapter = getChapterByRoute(
      '01-local-backend',
      '03-jwt-authentication'
    );
    expect(authChapter?.id).toBe('01-03');

    const { prev, next } = getAdjacentChapters('01-03');
    expect(prev?.id).toBe('01-02');
    expect(next?.id).toBe('01-04');

    expect(searchChapters('presigned').some((c) => c.id === '03-01')).toBe(true);
    expect(searchChapters('HttpOnly').some((c) => c.id === '01-03')).toBe(true);
    expect(searchChapters('สถาปัตยกรรม').some((c) => c.id === '00-01')).toBe(true);
    expect(searchChapters('คุกกี้').some((c) => c.id === '01-03')).toBe(true);
  });
});
