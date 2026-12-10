export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export type DiagramKey =
  | 'system-topology'
  | 'presigned-upload'
  | 'cache-aside'
  | 'multi-stage-docker'
  | 'nginx-proxy'
  | 'compose-network'
  | 'cicd-pipeline';

export const VALID_DIAGRAM_KEYS: readonly DiagramKey[] = [
  'system-topology',
  'presigned-upload',
  'cache-aside',
  'multi-stage-docker',
  'nginx-proxy',
  'compose-network',
  'cicd-pipeline',
] as const;

export interface ChapterFrontmatter {
  id: string;
  module: string;
  moduleTitle: string;
  order: number;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  difficulty: Difficulty;
  tools: string[];
  diagram?: DiagramKey;
  checklist: string[];
}

export interface HeadingItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface Chapter extends ChapterFrontmatter {
  slug: string;
  path: string;
  body: string;
  headings: HeadingItem[];
}

export interface ModuleGroup {
  id: string;
  title: string;
  order: number;
  chapters: Chapter[];
}

export interface ProgressState {
  checked: Record<string, boolean[]>;
  lastVisitedPath: string | null;
}

export interface GlossaryEntry {
  term: string;
  category: 'tool' | 'port' | 'env' | 'command';
  summary: string;
  example?: string;
  chapterPath: string;
}

export type VersionCategory =
  | 'runtime'
  | 'backend'
  | 'frontend'
  | 'docker'
  | 'cloud-ci';

export interface VersionEntry {
  name: string;
  version: string;
  category: VersionCategory;
  modules: string[];
  role: string;
  notes?: string;
  chapterPath: string;
}
