import type { ComponentType } from 'react';
import type { TocSection } from '@/components/navigation/TableOfContents';

export interface MdxLessonModule {
  default: ComponentType;
  sections?: TocSection[];
}

type LessonLoader = () => Promise<MdxLessonModule>;

const mdxModules = import.meta.glob<MdxLessonModule>('./chapter-*/*.mdx');

const lessonLoaderById = new Map<string, LessonLoader>();

for (const [filePath, loader] of Object.entries(mdxModules)) {
  const match = /\/(\d{2})-[^/]+\.mdx$/.exec(filePath);
  if (match) {
    const lessonId = `lesson-${match[1]}`;
    lessonLoaderById.set(lessonId, loader);
  }
}

export function getLessonLoader(lessonId: string): LessonLoader | undefined {
  return lessonLoaderById.get(lessonId);
}

export function hasAuthoredLesson(lessonId: string): boolean {
  return lessonLoaderById.has(lessonId);
}
