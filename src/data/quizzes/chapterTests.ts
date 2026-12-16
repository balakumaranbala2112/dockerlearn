import type { KnowledgeQuestion } from '@/lib/quiz';
import { CHAPTER_TESTS_01_05 } from './chapterTestsCh01_05';
import { CHAPTER_TESTS_06_09 } from './chapterTestsCh06_09';

export interface ChapterFinalTest {
  chapterId: string;
  chapterNumber: string;
  chapterSlug: string;
  title: string;
  passingScore: number;
  questions: KnowledgeQuestion[];
}

export const CHAPTER_FINAL_TESTS: ChapterFinalTest[] = [
  ...CHAPTER_TESTS_01_05,
  ...CHAPTER_TESTS_06_09,
];

export function getChapterFinalTest(chapterSlug: string): ChapterFinalTest | undefined {
  return CHAPTER_FINAL_TESTS.find((t) => t.chapterSlug === chapterSlug);
}
