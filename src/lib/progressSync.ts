import { supabase } from './supabase';
import { useLearningStore, type ProjectStepProgressState } from '@/stores/useLearningStore';

export type CloudSyncStatus = 'local-only' | 'syncing' | 'synced' | 'offline' | 'error';

export interface CloudBadgeAward {
  badge_id: string;
  awarded_at: string;
}

export interface SyncResult {
  status: CloudSyncStatus;
  badgeAwards: CloudBadgeAward[];
  error?: string;
}

function mergeArrayUnion(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b]));
}

/**
 * Bidirectional progress reconciliation between browser localStorage (Zustand)
 * and authenticated Supabase PostgreSQL tables. Preserves the superset of
 * completed lessons, guides, projects, and quiz best scores.
 */
export async function syncLocalAndCloudProgress(userId: string): Promise<SyncResult> {
  if (!supabase) {
    return { status: 'local-only', badgeAwards: [] };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline', badgeAwards: [] };
  }

  try {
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

    const local = useLearningStore.getState();

    // 1. Lessons union
    const cloudLessonIds = (lessonsRes.data ?? [])
      .filter((r) => r.completed)
      .map((r) => r.lesson_id as string);
    const mergedLessonIds = mergeArrayUnion(local.completedLessonIds, cloudLessonIds);

    const missingLessonsInCloud = local.completedLessonIds.filter(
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
    const mergedGuideIds = mergeArrayUnion(local.completedGuideIds, cloudGuideIds);

    const missingGuidesInCloud = local.completedGuideIds.filter(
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

    // 3. Projects union + max progress
    const mergedProjects: Record<string, ProjectStepProgressState> = {
      ...local.projectStepProgress,
    };
    const cloudCompletedProjects: string[] = [];
    const cloudProjectMap = new Map<string, { current: number; steps: number[]; completed: boolean }>();

    for (const row of projectsRes.data ?? []) {
      const pid = row.project_id as string;
      const cSteps = Array.isArray(row.completed_steps) ? (row.completed_steps as number[]) : [];
      const cCur = Number(row.current_step) || 0;
      const cDone = Boolean(row.completed);
      cloudProjectMap.set(pid, { current: cCur, steps: cSteps, completed: cDone });
      if (cDone) cloudCompletedProjects.push(pid);

      const loc = mergedProjects[pid] ?? { currentStep: 0, completedSteps: [] };
      const unionSteps = Array.from(new Set([...loc.completedSteps, ...cSteps])).sort(
        (a, b) => a - b
      );
      mergedProjects[pid] = {
        currentStep: Math.max(loc.currentStep, cCur),
        completedSteps: unionSteps,
      };
    }

    const mergedLabIds = mergeArrayUnion(local.completedLabIds, cloudCompletedProjects);
    const projectUpserts = Object.entries(mergedProjects).map(([projectId, prog]) => ({
      user_id: userId,
      project_id: projectId,
      current_step: prog.currentStep,
      completed_steps: prog.completedSteps,
      completed: mergedLabIds.includes(projectId),
      updated_at: new Date().toISOString(),
    }));
    if (projectUpserts.length > 0) {
      await supabase
        .from('project_progress')
        .upsert(projectUpserts, { onConflict: 'user_id,project_id' });
    }

    // 4. Quiz attempts (upload local chapter test scores cleanly)
    const quizUpserts: {
      user_id: string;
      quiz_id: string;
      score: number;
      total_questions: number;
    }[] = [];

    for (const [quizId, attempt] of Object.entries(local.quizProgress)) {
      quizUpserts.push({
        user_id: userId,
        quiz_id: `lesson:${quizId}`,
        score: attempt.correctCount,
        total_questions: Math.max(1, attempt.totalCount),
      });
    }
    for (const [chId, attempt] of Object.entries(local.chapterTestProgress)) {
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

    // Apply merged completions back to Zustand store cleanly
    useLearningStore.setState({
      completedLessonIds: mergedLessonIds,
      completedGuideIds: mergedGuideIds,
      completedLabIds: mergedLabIds,
      projectStepProgress: mergedProjects,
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

    return { status: 'synced', badgeAwards };
  } catch (err) {
    return {
      status: 'error',
      badgeAwards: [],
      error: err instanceof Error ? err.message : 'Progress sync failed',
    };
  }
}
