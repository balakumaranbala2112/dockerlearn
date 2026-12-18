export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface LessonMeta {
  id: string;
  number: number;
  slug: string;
  title: string;
  chapterId: string;
  chapterSlug: string;
  summary: string;
  readingTimeMinutes: number;
  hasInteractiveDiagram: boolean;
  keyConcepts: string[];
}

export interface ChapterMeta {
  id: string;
  number: string;
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  level: DifficultyLevel;
  prerequisites?: string[];
  lessons: LessonMeta[];
}

export interface FlattenedLesson extends LessonMeta {
  chapterTitle: string;
  chapterNumber: string;
  chapterLevel: DifficultyLevel;
}
