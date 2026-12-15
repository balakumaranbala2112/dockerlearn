import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface RecentLessonEntry {
  lessonId: string;
  visitedAt: string;
}

export interface QuizAttemptState {
  answers: Record<number, number>;
  correctCount: number;
  totalCount: number;
  updatedAt: string;
}

interface LearningState {
  completedLessonIds: string[];
  bookmarkedLessonIds: string[];
  recentlyViewed: RecentLessonEntry[];
  expandedChapterIds: string[];
  quizProgress: Record<string, QuizAttemptState>;
  toggleLessonComplete: (lessonId: string) => void;
  markLessonComplete: (lessonId: string) => void;
  toggleBookmark: (lessonId: string) => void;
  recordLessonVisit: (lessonId: string) => void;
  toggleChapterExpanded: (chapterId: string) => void;
  expandChapter: (chapterId: string) => void;
  saveQuizAnswers: (
    lessonId: string,
    answers: Record<number, number>,
    correctCount: number,
    totalCount: number
  ) => void;
  clearQuizAnswers: (lessonId: string) => void;
  resetProgress: () => void;
}

export const useLearningStore = create<LearningState>()(
  persist(
    (set, get) => ({
      completedLessonIds: [],
      bookmarkedLessonIds: [],
      recentlyViewed: [],
      expandedChapterIds: ['chapter-01'],
      quizProgress: {},

      toggleLessonComplete: (lessonId) => {
        const exists = get().completedLessonIds.includes(lessonId);
        set({
          completedLessonIds: exists
            ? get().completedLessonIds.filter((id) => id !== lessonId)
            : [...get().completedLessonIds, lessonId],
        });
      },

      markLessonComplete: (lessonId) => {
        if (get().completedLessonIds.includes(lessonId)) return;
        set({
          completedLessonIds: [...get().completedLessonIds, lessonId],
        });
      },

      toggleBookmark: (lessonId) => {
        const exists = get().bookmarkedLessonIds.includes(lessonId);
        set({
          bookmarkedLessonIds: exists
            ? get().bookmarkedLessonIds.filter((id) => id !== lessonId)
            : [...get().bookmarkedLessonIds, lessonId],
        });
      },

      recordLessonVisit: (lessonId) => {
        const filtered = get().recentlyViewed.filter((item) => item.lessonId !== lessonId);
        const updated = [
          { lessonId, visitedAt: new Date().toISOString() },
          ...filtered,
        ].slice(0, 12);
        set({ recentlyViewed: updated });
      },

      toggleChapterExpanded: (chapterId) => {
        const exists = get().expandedChapterIds.includes(chapterId);
        set({
          expandedChapterIds: exists
            ? get().expandedChapterIds.filter((id) => id !== chapterId)
            : [...get().expandedChapterIds, chapterId],
        });
      },

      expandChapter: (chapterId) => {
        if (get().expandedChapterIds.includes(chapterId)) return;
        set({
          expandedChapterIds: [...get().expandedChapterIds, chapterId],
        });
      },

      saveQuizAnswers: (lessonId, answers, correctCount, totalCount) => {
        set({
          quizProgress: {
            ...get().quizProgress,
            [lessonId]: {
              answers,
              correctCount,
              totalCount,
              updatedAt: new Date().toISOString(),
            },
          },
        });
      },

      clearQuizAnswers: (lessonId) => {
        const next = { ...get().quizProgress };
        delete next[lessonId];
        set({ quizProgress: next });
      },

      resetProgress: () => {
        set({
          completedLessonIds: [],
          bookmarkedLessonIds: [],
          recentlyViewed: [],
          quizProgress: {},
        });
      },
    }),
    {
      name: 'dockerlearn-progress',
    }
  )
);
