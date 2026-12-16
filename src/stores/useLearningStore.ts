import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface RecentLessonEntry {
  lessonId: string;
  visitedAt: string;
}

export type PreferredStack = 'node' | 'python' | 'go';

export interface QuizAttemptState {
  answers: Record<number, unknown>;
  correctCount: number;
  totalCount: number;
  missedQuestionIndices: number[];
  updatedAt: string;
}

export interface ChapterTestAttemptState {
  answers: Record<number, unknown>;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  missedTopicIds: string[];
  updatedAt: string;
}

function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

interface LearningState {
  completedLessonIds: string[];
  bookmarkedLessonIds: string[];
  recentlyViewed: RecentLessonEntry[];
  expandedChapterIds: string[];
  quizProgress: Record<string, QuizAttemptState>;
  chapterTestProgress: Record<string, ChapterTestAttemptState>;
  preferredStack: PreferredStack;
  completedLabIds: string[];
  completedChallengeIds: string[];
  xp: number;
  streakDays: number;
  lastStudyDate: string | null;
  awardedXpKeys: string[];
  toggleLessonComplete: (lessonId: string) => void;
  setPreferredStack: (stack: PreferredStack) => void;
  markLabComplete: (labId: string) => void;
  markChallengeComplete: (challengeId: string) => void;
  markLessonComplete: (lessonId: string) => void;
  toggleBookmark: (lessonId: string) => void;
  recordLessonVisit: (lessonId: string) => void;
  toggleChapterExpanded: (chapterId: string) => void;
  expandChapter: (chapterId: string) => void;
  saveQuizAnswers: (
    lessonId: string,
    answers: Record<number, unknown>,
    correctCount: number,
    totalCount: number,
    missedQuestionIndices?: number[],
    correctQuestionIndices?: number[]
  ) => void;
  clearQuizAnswers: (lessonId: string) => void;
  saveChapterTestAnswers: (
    chapterId: string,
    answers: Record<number, unknown>,
    correctCount: number,
    totalCount: number,
    missedTopicIds: string[],
    correctQuestionIndices: number[]
  ) => void;
  clearChapterTestAnswers: (chapterId: string) => void;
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
      chapterTestProgress: {},
      preferredStack: 'node',
      completedLabIds: [],
      completedChallengeIds: [],
      xp: 0,
      streakDays: 0,
      lastStudyDate: null,
      awardedXpKeys: [],

      setPreferredStack: (stack) => set({ preferredStack: stack }),

      markLabComplete: (labId) => {
        if (get().completedLabIds.includes(labId)) return;
        const key = `lab:${labId}`;
        const alreadyAwarded = get().awardedXpKeys.includes(key);
        set({
          completedLabIds: [...get().completedLabIds, labId],
          xp: alreadyAwarded ? get().xp : get().xp + 50,
          awardedXpKeys: alreadyAwarded ? get().awardedXpKeys : [...get().awardedXpKeys, key],
        });
      },

      markChallengeComplete: (challengeId) => {
        if (get().completedChallengeIds.includes(challengeId)) return;
        const key = `challenge:${challengeId}`;
        const alreadyAwarded = get().awardedXpKeys.includes(key);
        set({
          completedChallengeIds: [...get().completedChallengeIds, challengeId],
          xp: alreadyAwarded ? get().xp : get().xp + 60,
          awardedXpKeys: alreadyAwarded ? get().awardedXpKeys : [...get().awardedXpKeys, key],
        });
      },

      toggleLessonComplete: (lessonId) => {
        const exists = get().completedLessonIds.includes(lessonId);
        if (exists) {
          set({
            completedLessonIds: get().completedLessonIds.filter((id) => id !== lessonId),
          });
          return;
        }

        const today = getLocalDateKey();
        const yesterday = getYesterdayDateKey();
        const last = get().lastStudyDate;
        const nextStreak =
          last === today ? Math.max(1, get().streakDays) : last === yesterday ? get().streakDays + 1 : 1;

        const key = `lesson:${lessonId}`;
        const alreadyAwarded = get().awardedXpKeys.includes(key);

        set({
          completedLessonIds: [...get().completedLessonIds, lessonId],
          xp: alreadyAwarded ? get().xp : get().xp + 25,
          awardedXpKeys: alreadyAwarded ? get().awardedXpKeys : [...get().awardedXpKeys, key],
          streakDays: nextStreak,
          lastStudyDate: today,
        });
      },

      markLessonComplete: (lessonId) => {
        if (get().completedLessonIds.includes(lessonId)) return;
        get().toggleLessonComplete(lessonId);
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

        const today = getLocalDateKey();
        const yesterday = getYesterdayDateKey();
        const last = get().lastStudyDate;
        const nextStreak =
          last === today ? Math.max(1, get().streakDays) : last === yesterday ? get().streakDays + 1 : 1;

        set({
          recentlyViewed: updated,
          streakDays: nextStreak,
          lastStudyDate: today,
        });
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

      saveQuizAnswers: (
        lessonId,
        answers,
        correctCount,
        totalCount,
        missedQuestionIndices = [],
        correctQuestionIndices = []
      ) => {
        const awarded = new Set(get().awardedXpKeys);
        let addedXp = 0;

        for (const qIdx of correctQuestionIndices) {
          const key = `quiz-q:${lessonId}:${qIdx}`;
          if (!awarded.has(key)) {
            awarded.add(key);
            addedXp += 10;
          }
        }

        if (totalCount > 0 && correctCount === totalCount) {
          const perfectKey = `quiz-perfect:${lessonId}`;
          if (!awarded.has(perfectKey)) {
            awarded.add(perfectKey);
            addedXp += 15;
          }
        }

        const today = getLocalDateKey();
        const yesterday = getYesterdayDateKey();
        const last = get().lastStudyDate;
        const nextStreak =
          last === today ? Math.max(1, get().streakDays) : last === yesterday ? get().streakDays + 1 : 1;

        set({
          quizProgress: {
            ...get().quizProgress,
            [lessonId]: {
              answers,
              correctCount,
              totalCount,
              missedQuestionIndices,
              updatedAt: new Date().toISOString(),
            },
          },
          xp: get().xp + addedXp,
          awardedXpKeys: [...awarded],
          streakDays: nextStreak,
          lastStudyDate: today,
        });
      },

      clearQuizAnswers: (lessonId) => {
        const next = { ...get().quizProgress };
        delete next[lessonId];
        set({ quizProgress: next });
      },

      saveChapterTestAnswers: (
        chapterId,
        answers,
        correctCount,
        totalCount,
        missedTopicIds,
        correctQuestionIndices
      ) => {
        const passed = totalCount > 0 && correctCount / totalCount >= 0.7;
        const awarded = new Set(get().awardedXpKeys);
        let addedXp = 0;

        for (const qIdx of correctQuestionIndices) {
          const key = `chapter-q:${chapterId}:${qIdx}`;
          if (!awarded.has(key)) {
            awarded.add(key);
            addedXp += 15;
          }
        }

        if (passed) {
          const passKey = `chapter-pass:${chapterId}`;
          if (!awarded.has(passKey)) {
            awarded.add(passKey);
            addedXp += 100;
          }
        }

        const today = getLocalDateKey();
        const yesterday = getYesterdayDateKey();
        const last = get().lastStudyDate;
        const nextStreak =
          last === today ? Math.max(1, get().streakDays) : last === yesterday ? get().streakDays + 1 : 1;

        set({
          chapterTestProgress: {
            ...get().chapterTestProgress,
            [chapterId]: {
              answers,
              correctCount,
              totalCount,
              passed,
              missedTopicIds,
              updatedAt: new Date().toISOString(),
            },
          },
          xp: get().xp + addedXp,
          awardedXpKeys: [...awarded],
          streakDays: nextStreak,
          lastStudyDate: today,
        });
      },

      clearChapterTestAnswers: (chapterId) => {
        const next = { ...get().chapterTestProgress };
        delete next[chapterId];
        set({ chapterTestProgress: next });
      },

      resetProgress: () => {
        set({
          completedLessonIds: [],
          bookmarkedLessonIds: [],
          recentlyViewed: [],
          quizProgress: {},
          chapterTestProgress: {},
          xp: 0,
          streakDays: 0,
          lastStudyDate: null,
          awardedXpKeys: [],
        });
      },
    }),
    {
      name: 'dockerlearn-progress',
    }
  )
);
