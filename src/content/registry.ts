import type { ComponentType } from 'react';
import type { TocSection } from '@/components/navigation/TableOfContents';

export interface MdxLessonModule {
  default: ComponentType;
  sections?: TocSection[];
}

type LessonLoader = () => Promise<MdxLessonModule>;
type RawLessonLoader = () => Promise<string>;

export interface LessonSourceMeta {
  chapterFolder: string;
  fileName: string;
  loadRaw: RawLessonLoader;
}

const mdxModules = import.meta.glob<MdxLessonModule>('./chapter-*/*.mdx');
const rawMdxModules = import.meta.glob<string>('./chapter-*/*.mdx', {
  query: '?raw',
  import: 'default',
});

const lessonLoaderById = new Map<string, LessonLoader>();
const lessonSourceMetaById = new Map<string, LessonSourceMeta>();

for (const [filePath, loader] of Object.entries(mdxModules)) {
  const match = /^\.\/(chapter-\d+)\/((\d{2})-[^/?]+\.mdx)/.exec(filePath);
  if (match) {
    const [, , , numStr] = match;
    lessonLoaderById.set(`lesson-${numStr}`, loader);
  }
}

for (const [filePath, rawLoader] of Object.entries(rawMdxModules)) {
  const match = /^\.\/(chapter-\d+)\/((\d{2})-[^/?]+\.mdx)/.exec(filePath);
  if (match) {
    const [, chapterFolder, fileName, numStr] = match;
    lessonSourceMetaById.set(`lesson-${numStr}`, {
      chapterFolder,
      fileName,
      loadRaw: rawLoader,
    });
  }
}

export function getLessonLoader(lessonId: string): LessonLoader | undefined {
  return lessonLoaderById.get(lessonId);
}

export function hasAuthoredLesson(lessonId: string): boolean {
  return lessonLoaderById.has(lessonId);
}

export function getLessonSourceMeta(lessonId: string): LessonSourceMeta | undefined {
  return lessonSourceMetaById.get(lessonId);
}
