import {
  VALID_DIAGRAM_KEYS,
  type Chapter,
  type DiagramKey,
  type Difficulty,
  type HeadingItem,
  type ModuleGroup,
} from '../types/playbook';
import { parseFrontmatter } from './frontmatter';

const rawModules = import.meta.glob('../../content/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~()[\]{}?!.,:;'"/\\&+=<>]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export function extractHeadings(markdown: string): HeadingItem[] {
  const headings: HeadingItem[] = [];
  const seen = new Map<string, number>();
  let inCodeFence = false;

  for (const line of markdown.replace(/\r\n/g, '\n').split('\n')) {
    if (line.trim().startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    const match = line.match(/^(#{2,3})\s+(.+?)\s*$/);
    if (!match) continue;

    const level = match[1].length as 2 | 3;
    const text = match[2].replace(/\s+#+\s*$/, '').trim();
    const baseId = slugifyHeading(text) || 'section';
    const count = seen.get(baseId) ?? 0;
    seen.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;

    headings.push({ id, text, level });
  }

  return headings;
}

function isValidDiagramKey(value: unknown): value is DiagramKey {
  return (
    typeof value === 'string' &&
    (VALID_DIAGRAM_KEYS as readonly string[]).includes(value)
  );
}

function toDifficulty(value: unknown): Difficulty {
  if (value === 'beginner' || value === 'intermediate' || value === 'advanced') {
    return value;
  }
  return 'beginner';
}

function buildChapters(): Chapter[] {
  const chapters: Chapter[] = [];

  for (const [filePath, raw] of Object.entries(rawModules)) {
    const match = filePath.match(/content\/([^/]+)\/([^/]+)\.md$/);
    if (!match) continue;
    const [, folderModule, slug] = match;
    if (!raw || !raw.trim()) continue;

    const { data, content } = parseFrontmatter(raw);
    const module = typeof data.module === 'string' ? data.module : folderModule;
    const id = typeof data.id === 'string' ? data.id : `${module}-${slug}`;
    const order = typeof data.order === 'number' ? data.order : 999;
    const title = typeof data.title === 'string' ? data.title : slug;
    const subtitle = typeof data.subtitle === 'string' ? data.subtitle : '';
    const moduleTitle =
      typeof data.moduleTitle === 'string' ? data.moduleTitle : module;
    const estimatedMinutes =
      typeof data.estimatedMinutes === 'number' ? data.estimatedMinutes : 20;
    const difficulty = toDifficulty(data.difficulty);
    const tools = Array.isArray(data.tools)
      ? data.tools.map((t) => String(t))
      : [];
    const checklist = Array.isArray(data.checklist)
      ? data.checklist.map((item) => String(item))
      : [];
    const diagram = isValidDiagramKey(data.diagram) ? data.diagram : undefined;

    chapters.push({
      id,
      module,
      moduleTitle,
      order,
      title,
      subtitle,
      estimatedMinutes,
      difficulty,
      tools,
      diagram,
      checklist,
      slug,
      path: `/chapter/${module}/${slug}`,
      body: content.trim(),
      headings: extractHeadings(content),
    });
  }

  return chapters.sort((a, b) => a.order - b.order);
}

let cachedChapters: Chapter[] | null = null;

export function getAllChapters(): Chapter[] {
  if (!cachedChapters) {
    cachedChapters = buildChapters();
  }
  return cachedChapters;
}

export function getModules(): ModuleGroup[] {
  const map = new Map<string, ModuleGroup>();

  for (const chapter of getAllChapters()) {
    const existing = map.get(chapter.module);
    if (existing) {
      existing.chapters.push(chapter);
    } else {
      const moduleOrder = parseInt(chapter.module.split('-')[0] ?? '99', 10);
      map.set(chapter.module, {
        id: chapter.module,
        title: chapter.moduleTitle,
        order: Number.isNaN(moduleOrder) ? 99 : moduleOrder,
        chapters: [chapter],
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.order - b.order);
}

export function getChapterByRoute(
  moduleId: string,
  slug: string
): Chapter | undefined {
  return getAllChapters().find(
    (chapter) => chapter.module === moduleId && chapter.slug === slug
  );
}

export function getAdjacentChapters(chapterId: string): {
  prev: Chapter | null;
  next: Chapter | null;
} {
  const chapters = getAllChapters();
  const idx = chapters.findIndex((c) => c.id === chapterId);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? chapters[idx - 1] : null,
    next: idx < chapters.length - 1 ? chapters[idx + 1] : null,
  };
}

export function searchChapters(query: string): Chapter[] {
  const q = query.trim().toLowerCase();
  if (!q) return getAllChapters();

  return getAllChapters().filter((chapter) => {
    const haystack = [
      chapter.title,
      chapter.subtitle,
      chapter.moduleTitle,
      ...chapter.tools,
      ...chapter.headings.map((h) => h.text),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}
