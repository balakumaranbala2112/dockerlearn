import { create } from 'zustand';
import { persist } from 'zustand/middleware';

let cachedStepCountResolver: ((projectId: string) => number | undefined) | null = null;

function resolveStepCountSafely(projectId: string): number | undefined {
  return cachedStepCountResolver ? cachedStepCountResolver(projectId) : undefined;
}

export interface RecentLessonEntry {
  lessonId: string;
  visitedAt: string;
}

export type PreferredStack = 'node' | 'python' | 'go';

export interface ProjectStepProgressState {
  currentStep: number;
  completedSteps: number[];
}

export function getHighestUnlockedStepIndex(
  completedSteps: readonly number[],
  totalSteps: number
): number {
  const maxIdx = Math.max(0, totalSteps - 1);
  const doneSet = new Set(
    completedSteps.filter((n) => Number.isInteger(n) && n >= 0 && n <= maxIdx)
  );
  let highest = 0;
  while (highest < maxIdx && doneSet.has(highest)) {
    highest += 1;
  }
  return highest;
}

export function sanitizeProjectProgress(
  raw: Partial<ProjectStepProgressState> | undefined,
  totalSteps: number
): ProjectStepProgressState {
  const safeTotal = Math.max(1, totalSteps);
  const maxIdx = safeTotal - 1;
  const rawCompleted = Array.isArray(raw?.completedSteps) ? raw.completedSteps : [];
  const cleanCompleted = Array.from(
    new Set(
      rawCompleted.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= maxIdx)
    )
  ).sort((a, b) => a - b);

  // Enforce sequential completion prefix so corrupted/jumped steps cannot persist
  const sequentialCompleted: number[] = [];
  for (let i = 0; i < safeTotal; i += 1) {
    if (cleanCompleted.includes(i)) {
      sequentialCompleted.push(i);
    } else {
      break;
    }
  }

  const highestUnlocked = getHighestUnlockedStepIndex(sequentialCompleted, safeTotal);
  const rawStep =
    typeof raw?.currentStep === 'number' && Number.isInteger(raw.currentStep)
      ? raw.currentStep
      : 0;
  const safeCurrentStep = Math.min(Math.max(0, rawStep), highestUnlocked);

  return {
    currentStep: safeCurrentStep,
    completedSteps: sequentialCompleted,
  };
}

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
  completedGuideIds: string[];
  projectStepProgress: Record<string, ProjectStepProgressState>;
  pendingProjectResets: string[];
  localProgressRevision: number;
  xp: number;
  streakDays: number;
  lastStudyDate: string | null;
  awardedXpKeys: string[];
  toggleLessonComplete: (lessonId: string) => void;
  setPreferredStack: (stack: PreferredStack) => void;
  markLabComplete: (labId: string) => void;
  markChallengeComplete: (challengeId: string) => void;
  toggleGuideComplete: (guideId: string) => void;
  setProjectCurrentStep: (projectId: string, stepIndex: number, totalSteps?: number) => void;
  markProjectStepComplete: (
    projectId: string,
    stepIndex: number,
    totalSteps: number,
    options?: { advance?: boolean }
  ) => void;
  resetProjectProgress: (projectId: string) => void;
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
  exportProgressJson: () => string;
  importProgressJson: (rawJson: string) => { ok: boolean; error?: string };
  resetProgress: () => void;
}

/**
 * Pure migration helper for persisted Zustand store versions.
 * Preserves existing completedSteps, completedLabIds, and XP whenever a project
 * grows or shrinks in step count, positioning currentStep on the first incomplete step.
 */
export function migrateLearningState(
  persistedState: unknown,
  version: number,
  resolveStepCount: (projectId: string) => number | undefined = resolveStepCountSafely
): Record<string, unknown> {
  if (!persistedState || typeof persistedState !== 'object') {
    return {};
  }
  const state = { ...(persistedState as Record<string, unknown>) };

  if (!Array.isArray(state.pendingProjectResets)) {
    state.pendingProjectResets = [];
  }
  if (typeof state.localProgressRevision !== 'number') {
    state.localProgressRevision = 0;
  }

  const rawProgress = state.projectStepProgress;
  if (rawProgress && typeof rawProgress === 'object' && !Array.isArray(rawProgress)) {
    const migrated: Record<string, ProjectStepProgressState> = {};
    for (const [projId, prog] of Object.entries(rawProgress as Record<string, ProjectStepProgressState>)) {
      if (!prog || typeof prog !== 'object') continue;
      const count = resolveStepCount(projId);
      if (count === undefined) {
        // Never destructively clamp unknown project IDs
        migrated[projId] = prog;
      } else {
        const clean = sanitizeProjectProgress(prog, count);
        if (version < 1 && clean.completedSteps.length > 0 && clean.completedSteps.length < count) {
          migrated[projId] = {
            completedSteps: clean.completedSteps,
            currentStep: getHighestUnlockedStepIndex(clean.completedSteps, count),
          };
        } else {
          migrated[projId] = clean;
        }
      }
    }
    state.projectStepProgress = migrated;
  }

  return state;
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
      completedGuideIds: [],
      projectStepProgress: {},
      pendingProjectResets: [],
      localProgressRevision: 0,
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

      toggleGuideComplete: (guideId) => {
        const current = get().completedGuideIds;
        if (current.includes(guideId)) {
          set({ completedGuideIds: current.filter((id) => id !== guideId) });
        } else {
          set({ completedGuideIds: [...current, guideId] });
        }
      },

      setProjectCurrentStep: (projectId, stepIndex, totalSteps) => {
        const count = totalSteps ?? resolveStepCountSafely(projectId);
        const raw = get().projectStepProgress[projectId];
        if (count === undefined) {
          const existingSteps = Array.isArray(raw?.completedSteps) ? raw.completedSteps : [];
          set({
            projectStepProgress: {
              ...get().projectStepProgress,
              [projectId]: {
                currentStep: Math.max(0, Math.trunc(stepIndex)),
                completedSteps: existingSteps,
              },
            },
            localProgressRevision: get().localProgressRevision + 1,
          });
          return;
        }
        const current = sanitizeProjectProgress(raw, count);
        const highestUnlocked = getHighestUnlockedStepIndex(current.completedSteps, count);
        const clampedStep = Math.min(Math.max(0, Math.trunc(stepIndex)), highestUnlocked);
        set({
          projectStepProgress: {
            ...get().projectStepProgress,
            [projectId]: {
              ...current,
              currentStep: clampedStep,
            },
          },
          localProgressRevision: get().localProgressRevision + 1,
        });
      },

      markProjectStepComplete: (projectId, stepIndex, totalSteps, options) => {
        const count = totalSteps ?? resolveStepCountSafely(projectId);
        if (count === undefined) return;
        const current = sanitizeProjectProgress(get().projectStepProgress[projectId], count);
        const highestUnlocked = getHighestUnlockedStepIndex(current.completedSteps, count);
        const safeStep = Math.min(Math.max(0, Math.trunc(stepIndex)), highestUnlocked);
        const nextCompleted = current.completedSteps.includes(safeStep)
          ? current.completedSteps
          : [...current.completedSteps, safeStep].sort((a, b) => a - b);

        const nextUnlocked = getHighestUnlockedStepIndex(nextCompleted, count);
        const shouldAdvance = options?.advance !== false;
        const nextStep = shouldAdvance
          ? Math.min(nextUnlocked, safeStep + 1, Math.max(0, count - 1))
          : safeStep;

        set({
          projectStepProgress: {
            ...get().projectStepProgress,
            [projectId]: {
              currentStep: nextStep,
              completedSteps: nextCompleted,
            },
          },
          localProgressRevision: get().localProgressRevision + 1,
        });

        if (nextCompleted.length >= count) {
          get().markLabComplete(projectId);
        }
      },

      resetProjectProgress: (projectId) => {
        const next = { ...get().projectStepProgress };
        delete next[projectId];
        const pending = get().pendingProjectResets;
        set({
          projectStepProgress: next,
          completedLabIds: get().completedLabIds.filter((id) => id !== projectId),
          pendingProjectResets: pending.includes(projectId) ? pending : [...pending, projectId],
          localProgressRevision: get().localProgressRevision + 1,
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
        const current = Array.isArray(get().expandedChapterIds) ? get().expandedChapterIds : [];
        const isAlreadyOnlyOpen = current.length === 1 && current[0] === chapterId;
        set({
          expandedChapterIds: isAlreadyOnlyOpen ? [] : [chapterId],
        });
      },

      expandChapter: (chapterId) => {
        const current = Array.isArray(get().expandedChapterIds) ? get().expandedChapterIds : [];
        if (current.length === 1 && current[0] === chapterId) return;
        set({
          expandedChapterIds: [chapterId],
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

      exportProgressJson: () => {
        const s = get();
        return JSON.stringify(
          {
            version: 1,
            exportedAt: new Date().toISOString(),
            completedLessonIds: s.completedLessonIds,
            bookmarkedLessonIds: s.bookmarkedLessonIds,
            recentlyViewed: s.recentlyViewed,
            expandedChapterIds: s.expandedChapterIds,
            quizProgress: s.quizProgress,
            chapterTestProgress: s.chapterTestProgress,
            preferredStack: s.preferredStack,
            completedLabIds: s.completedLabIds,
            completedChallengeIds: s.completedChallengeIds,
            completedGuideIds: s.completedGuideIds,
            projectStepProgress: s.projectStepProgress,
            xp: s.xp,
            streakDays: s.streakDays,
            lastStudyDate: s.lastStudyDate,
            awardedXpKeys: s.awardedXpKeys,
          },
          null,
          2
        );
      },

      importProgressJson: (rawJson) => {
        try {
          const parsed = JSON.parse(rawJson) as Record<string, unknown>;
          if (!parsed || typeof parsed !== 'object') {
            return { ok: false, error: 'Backup file does not contain a valid JSON object.' };
          }
          const strArray = (v: unknown, fallback: string[]) =>
            Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : fallback;
          const objRecord = <T,>(v: unknown, fallback: Record<string, T>) =>
            v && typeof v === 'object' && !Array.isArray(v)
              ? (v as Record<string, T>)
              : fallback;

          const stack =
            parsed.preferredStack === 'python' ||
            parsed.preferredStack === 'go' ||
            parsed.preferredStack === 'node'
              ? parsed.preferredStack
              : get().preferredStack;

          const recent = Array.isArray(parsed.recentlyViewed)
            ? parsed.recentlyViewed.filter(
                (entry): entry is RecentLessonEntry =>
                  Boolean(entry) &&
                  typeof entry === 'object' &&
                  typeof (entry as RecentLessonEntry).lessonId === 'string' &&
                  typeof (entry as RecentLessonEntry).visitedAt === 'string'
              )
            : get().recentlyViewed;

          const rawExpanded = strArray(parsed.expandedChapterIds, get().expandedChapterIds);
          set({
            completedLessonIds: strArray(parsed.completedLessonIds, get().completedLessonIds),
            bookmarkedLessonIds: strArray(parsed.bookmarkedLessonIds, get().bookmarkedLessonIds),
            expandedChapterIds: rawExpanded.length > 0 ? [rawExpanded[0]] : ['chapter-01'],
            completedLabIds: strArray(parsed.completedLabIds, get().completedLabIds),
            completedChallengeIds: strArray(parsed.completedChallengeIds, get().completedChallengeIds),
            completedGuideIds: strArray(parsed.completedGuideIds, get().completedGuideIds),
            quizProgress: objRecord<QuizAttemptState>(parsed.quizProgress, get().quizProgress),
            chapterTestProgress: objRecord<ChapterTestAttemptState>(
              parsed.chapterTestProgress,
              get().chapterTestProgress
            ),
            preferredStack: stack,
            recentlyViewed: recent,
            projectStepProgress: objRecord<ProjectStepProgressState>(
              parsed.projectStepProgress,
              get().projectStepProgress
            ),
            pendingProjectResets: strArray(
              parsed.pendingProjectResets,
              get().pendingProjectResets
            ),
            localProgressRevision: get().localProgressRevision + 1,
            xp: typeof parsed.xp === 'number' && parsed.xp >= 0 ? parsed.xp : get().xp,
            streakDays:
              typeof parsed.streakDays === 'number' && parsed.streakDays >= 0
                ? parsed.streakDays
                : get().streakDays,
            lastStudyDate:
              typeof parsed.lastStudyDate === 'string' || parsed.lastStudyDate === null
                ? parsed.lastStudyDate
                : get().lastStudyDate,
            awardedXpKeys: strArray(parsed.awardedXpKeys, get().awardedXpKeys),
          });
          return { ok: true };
        } catch {
          return { ok: false, error: 'Could not parse JSON backup file.' };
        }
      },

      resetProgress: () => {
        set({
          completedLessonIds: [],
          bookmarkedLessonIds: [],
          recentlyViewed: [],
          quizProgress: {},
          chapterTestProgress: {},
          completedLabIds: [],
          completedChallengeIds: [],
          completedGuideIds: [],
          projectStepProgress: {},
          pendingProjectResets: [],
          localProgressRevision: get().localProgressRevision + 1,
          xp: 0,
          streakDays: 0,
          lastStudyDate: null,
          awardedXpKeys: [],
        });
      },
    }),
    {
      name: 'dockerlearn-progress',
      version: 1,
      migrate: (persistedState, version) => migrateLearningState(persistedState, version),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (!Array.isArray(state.expandedChapterIds)) {
          state.expandChapter('chapter-01');
        } else if (state.expandedChapterIds.length > 1) {
          state.expandChapter(state.expandedChapterIds[state.expandedChapterIds.length - 1]);
        }
        if (state.projectStepProgress && Object.keys(state.projectStepProgress).length > 0) {
          void import('@/data/projects')
            .then(({ getProjectStepCount }) => {
              cachedStepCountResolver = getProjectStepCount;
              useLearningStore.setState((curr) => {
                const next: Record<string, ProjectStepProgressState> = {};
                let changed = false;
                for (const [projId, prog] of Object.entries(curr.projectStepProgress)) {
                  const count = getProjectStepCount(projId);
                  if (count === undefined) {
                    next[projId] = prog;
                  } else {
                    const clean = sanitizeProjectProgress(prog, count);
                    next[projId] = clean;
                    if (
                      clean.currentStep !== prog.currentStep ||
                      clean.completedSteps.length !== prog.completedSteps.length
                    ) {
                      changed = true;
                    }
                  }
                }
                return changed ? { projectStepProgress: next } : curr;
              });
            })
            .catch(() => {
              // Keep existing progress intact if offline/preload failed
            });
        }
      },
    }
  )
);
