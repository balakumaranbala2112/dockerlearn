import { ALL_LESSONS } from '@/data/curriculum/chapters';
import type { FlattenedLesson } from '@/data/curriculum/types';

export interface SearchableLesson {
  lesson: FlattenedLesson;
  plainText: string;
}

const rawMdxLoaders = import.meta.glob<string>('../content/chapter-*/*.mdx', {
  query: '?raw',
  import: 'default',
});

let indexPromise: Promise<SearchableLesson[]> | null = null;

function stripMdxToPlainText(raw: string): string {
  return raw
    .replace(/export\s+const\s+sections\s*=\s*\[[\s\S]*?\];/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\{`([^`]*)`\}/g, ' $1 ')
    .replace(/[`*_#>\[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getSearchIndex(): Promise<SearchableLesson[]> {
  if (!indexPromise) {
    indexPromise = (async () => {
      const textByLessonId = new Map<string, string>();
      const entries = Object.entries(rawMdxLoaders);

      await Promise.all(
        entries.map(async ([filePath, loader]) => {
          const match = /\/(\d{2})-[^/]+\.mdx$/.exec(filePath);
          if (!match) return;
          const lessonId = `lesson-${match[1]}`;
          try {
            const raw = await loader();
            textByLessonId.set(lessonId, stripMdxToPlainText(raw));
          } catch {
            // ignore individual load error
          }
        })
      );

      return ALL_LESSONS.map((lesson) => ({
        lesson,
        plainText: textByLessonId.get(lesson.id) ?? '',
      }));
    })();
  }
  return indexPromise;
}

export function extractMatchSnippet(text: string, query: string): string | null {
  if (!text || !query) return null;
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx === -1) return null;

  const start = Math.max(0, idx - 45);
  const end = Math.min(text.length, idx + query.length + 75);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < text.length ? '...' : '';
  return `${prefix}${text.slice(start, end).trim()}${suffix}`;
}
