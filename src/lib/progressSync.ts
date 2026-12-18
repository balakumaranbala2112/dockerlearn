import { supabase } from './supabase';
import { getProjectStepCount } from '@/data/projects';
import {
  getHighestUnlockedStepIndex,
  sanitizeProjectProgress,
  useLearningStore,
  type ProjectStepProgressState,
} from '@/stores/useLearningStore';

export type CloudSyncStatus = 'local-only' | 'syncing' | 'synced' | 'offline' | 'error';

export interface CloudBadgeAward {
  badge_id: string;
  awarded_at: string;
}

export interface SyncResult {
  status: CloudSyncStatus;
  badgeAwards: CloudBadgeAward[];
  error?: string;
  needsResync?: boolean;
}

export interface CloudProjectRow {
  project_id: string;
  current_step: number;
  completed_steps: number[] | null;
  completed: boolean;
}

function mergeArrayUnion(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b]));
}

/**
 * Pure reconciliation helper for project progress between local store and Supabase rows.
 * - Skips cloud rows for any project ID in `pendingResets` so resets survive sync.
 * - Never uses Math.max on currentStep when local progress already exists, preserving Previous Step.
 * - Unknown project IDs are preserved without destructive truncation.
 */
export function mergeProjectProgress(
  localProgress: Record<string, ProjectStepProgressState>,
  localCompletedLabIds: readonly string[],
  cloudRows: readonly CloudProjectRow[],
  pendingResets: readonly string[],
  resolveStepCount: (projectId: string) => number | undefined = getProjectStepCount
): {
  projectStepProgress: Record<string, ProjectStepProgressState>;
  completedLabIds: string[];
} {
  const pendingSet = new Set(pendingResets);
  const mergedProjects: Record<string, ProjectStepProgressState> = {};

  for (const [pid, prog] of Object.entries(localProgress)) {
    const count = resolveStepCount(pid);
    mergedProjects[pid] = count === undefined ? prog : sanitizeProjectProgress(prog, count);
  }

  const mergedLabSet = new Set(localCompletedLabIds.filter((id) => !pendingSet.has(id)));

  for (const row of cloudRows) {
    const pid = row.project_id;
    if (!pid || pendingSet.has(pid)) {
      continue;
    }

    const count = resolveStepCount(pid);
    const cSteps = Array.isArray(row.completed_steps) ? row.completed_steps : [];
    const cCur = Number(row.current_step) || 0;
    const loc = mergedProjects[pid];

    if (count === undefined) {
      const unionSteps = Array.from(
        new Set([...(loc?.completedSteps ?? []), ...cSteps])
      ).sort((a, b) => a - b);
      mergedProjects[pid] = {
        currentStep: loc !== undefined ? loc.currentStep : Math.max(0, cCur),
        completedSteps: unionSteps,
      };
      if (row.completed) {
        mergedLabSet.add(pid);
      }
      continue;
    }

    const combinedSteps = Array.from(
      new Set([...(loc?.completedSteps ?? []), ...cSteps])
    ).sort((a, b) => a - b);
    const sanitizedCompleted = sanitizeProjectProgress(
      { currentStep: 0, completedSteps: combinedSteps },
      count
    ).completedSteps;
    const highestUnlocked = getHighestUnlockedStepIndex(sanitizedCompleted, count);

    // Local active step wins if present so Previous Step is never pushed forward by cloud
    const rawStep = loc !== undefined ? loc.currentStep : cCur;
    const safeStep = Math.min(Math.max(0, Math.trunc(rawStep)), highestUnlocked);

    mergedProjects[pid] = {
      currentStep: safeStep,
      completedSteps: sanitizedCompleted,
    };

    if (row.completed || sanitizedCompleted.length >= count) {
      mergedLabSet.add(pid);
    }
  }

  return {
    projectStepProgress: mergedProjects,
    completedLabIds: Array.from(mergedLabSet),
  };
}

/**
 * Bidirectional progress reconciliation between browser localStorage (Zustand)
 * and authenticated Supabase PostgreSQL tables. Re-reads live state after async
 * awaits and aborts stale project overwrites using `localProgressRevision`.
 */
export async function syncLocalAndCloudProgress(userId: string): Promise<SyncResult> {
  if (!supabase) {
    return { status: 'local-only', badgeAwards: [] };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline', badgeAwards: [] };
  }

  try {
    const startSnapshot = useLearningStore.getState();
    const startRevision = startSnapshot.localProgressRevision;

    // Step 0: Propagate any persisted pending project resets by deleting stale cloud rows FIRST
    const clearedResetIds: string[] = [];
    for (const pid of startSnapshot.pendingProjectResets) {
      const { error: delErr } = await supabase
        .from('project_progress')
        .delete()
        .eq('user_id', userId)
        .eq('project_id', pid);
      if (!delErr) {
        clearedResetIds.push(pid);
      }
    }

    if (clearedResetIds.length > 0) {
      useLearningStore.setState((curr) => ({
        pendingProjectResets: curr.pendingProjectResets.filter(
          (id) => !clearedResetIds.includes(id)
        ),
      }));
    }

    const [lessonsRes, guidesRes, projectsRes, quizzesRes] = await Promise.all([
      supabase.from('lesson_progress').select('lesson_id, completed').eq('user_id', userId),
      supabase.from('guide_progress').select('guide_id, completed').eq('user_id', userId),
      supabase
        .from('project_progress')
        .select('project_id, current_step, completed_steps, completed')
        .eq('user_id', userId),
      supabase
        .from('quiz_attempts')
        .select('quiz_id, score, total_questions, attempted_at')
        .eq('user_id', userId),
    ]);

    if (lessonsRes.error || guidesRes.error || projectsRes.error || quizzesRes.error) {
      return {
        status: 'error',
        badgeAwards: [],
        error:
          lessonsRes.error?.message ||
          guidesRes.error?.message ||
          projectsRes.error?.message ||
          quizzesRes.error?.message,
      };
    }

    // Re-read LIVE Zustand state after awaits to prevent lost-update overwrites
    const latest = useLearningStore.getState();
    const revisionChanged = latest.localProgressRevision !== startRevision;

    // 1. Lessons union
    const cloudLessonIds = (lessonsRes.data ?? [])
      .filter((r) => r.completed)
      .map((r) => r.lesson_id as string);

    const missingLessonsInCloud = latest.completedLessonIds.filter(
      (id) => !cloudLessonIds.includes(id)
    );
    if (missingLessonsInCloud.length > 0) {
      await supabase.from('lesson_progress').upsert(
        missingLessonsInCloud.map((lessonId) => ({
          user_id: userId,
          lesson_id: lessonId,
          completed: true,
        })),
        { onConflict: 'user_id,lesson_id' }
      );
    }

    // 2. Guides union
    const cloudGuideIds = (guidesRes.data ?? [])
      .filter((r) => r.completed)
      .map((r) => r.guide_id as string);

    const missingGuidesInCloud = latest.completedGuideIds.filter(
      (id) => !cloudGuideIds.includes(id)
    );
    if (missingGuidesInCloud.length > 0) {
      await supabase.from('guide_progress').upsert(
        missingGuidesInCloud.map((guideId) => ({
          user_id: userId,
          guide_id: guideId,
          module_id: 'complete',
          completed: true,
        })),
        { onConflict: 'user_id,guide_id,module_id' }
      );
    }

    // 3. Projects merge & upsert (only if revision has NOT shifted underneath us)
    let needsResync = revisionChanged;
    const mergedProjectsResult = revisionChanged
      ? null
      : mergeProjectProgress(
          latest.projectStepProgress,
          latest.completedLabIds,
          (projectsRes.data ?? []) as CloudProjectRow[],
          latest.pendingProjectResets
        );

    if (mergedProjectsResult) {
      const projectUpserts = Object.entries(mergedProjectsResult.projectStepProgress).map(
        ([projectId, prog]) => ({
          user_id: userId,
          project_id: projectId,
          current_step: prog.currentStep,
          completed_steps: prog.completedSteps,
          completed: mergedProjectsResult.completedLabIds.includes(projectId),
          updated_at: new Date().toISOString(),
        })
      );
      if (projectUpserts.length > 0) {
        await supabase
          .from('project_progress')
          .upsert(projectUpserts, { onConflict: 'user_id,project_id' });
      }
    }

    // 4. Quiz attempts
    const quizUpserts: {
      user_id: string;
      quiz_id: string;
      score: number;
      total_questions: number;
    }[] = [];

    for (const [quizId, attempt] of Object.entries(latest.quizProgress)) {
      quizUpserts.push({
        user_id: userId,
        quiz_id: `lesson:${quizId}`,
        score: attempt.correctCount,
        total_questions: Math.max(1, attempt.totalCount),
      });
    }
    for (const [chId, attempt] of Object.entries(latest.chapterTestProgress)) {
      quizUpserts.push({
        user_id: userId,
        quiz_id: `chapter:${chId}`,
        score: attempt.correctCount,
        total_questions: Math.max(1, attempt.totalCount),
      });
    }
    if (quizUpserts.length > 0) {
      await supabase.from('quiz_attempts').upsert(quizUpserts, { onConflict: 'user_id,quiz_id' });
    }

    // Functional setState checks live revision right at commit time
    useLearningStore.setState((curr) => {
      if (curr.localProgressRevision !== startRevision || !mergedProjectsResult) {
        needsResync = true;
        return {
          completedLessonIds: mergeArrayUnion(curr.completedLessonIds, cloudLessonIds),
          completedGuideIds: mergeArrayUnion(curr.completedGuideIds, cloudGuideIds),
        };
      }
      return {
        completedLessonIds: mergeArrayUnion(curr.completedLessonIds, cloudLessonIds),
        completedGuideIds: mergeArrayUnion(curr.completedGuideIds, cloudGuideIds),
        completedLabIds: mergedProjectsResult.completedLabIds,
        projectStepProgress: mergedProjectsResult.projectStepProgress,
      };
    });

    // 5. Reconcile authoritative server badges via RPC + read badge_awards
    let badgeAwards: CloudBadgeAward[] = [];
    const { data: rpcBadges, error: rpcErr } = await supabase.rpc('sync_my_badges');
    if (!rpcErr && Array.isArray(rpcBadges)) {
      badgeAwards = rpcBadges.map((b) => ({
        badge_id: b.badge_id as string,
        awarded_at: b.awarded_at as string,
      }));
    } else {
      const { data: fallbackBadges } = await supabase
        .from('badge_awards')
        .select('badge_id, awarded_at')
        .eq('user_id', userId);
      if (fallbackBadges) {
        badgeAwards = fallbackBadges as CloudBadgeAward[];
      }
    }

    return { status: 'synced', badgeAwards, needsResync };
  } catch (err) {
    return {
      status: 'error',
      badgeAwards: [],
      error: err instanceof Error ? err.message : 'Progress synchronization failed',
    };
  }
}
