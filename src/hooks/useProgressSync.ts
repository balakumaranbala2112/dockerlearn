import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLearningStore } from '@/stores/useLearningStore';
import {
  syncLocalAndCloudProgress,
  type CloudBadgeAward,
  type CloudSyncStatus,
} from '@/lib/progressSync';

export function useProgressSync() {
  const user = useAuthStore((s) => s.user);
  const configured = useAuthStore((s) => s.configured);

  const completedLessonIds = useLearningStore((s) => s.completedLessonIds);
  const completedGuideIds = useLearningStore((s) => s.completedGuideIds);
  const completedLabIds = useLearningStore((s) => s.completedLabIds);
  const projectStepProgress = useLearningStore((s) => s.projectStepProgress);
  const pendingProjectResets = useLearningStore((s) => s.pendingProjectResets);
  const chapterTestProgress = useLearningStore((s) => s.chapterTestProgress);

  const [status, setStatus] = useState<CloudSyncStatus>(configured && user ? 'syncing' : 'local-only');
  const [badgeAwards, setBadgeAwards] = useState<CloudBadgeAward[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const inFlightRef = useRef(false);
  const trailingQueuedRef = useRef(false);

  const runSync = useCallback(async () => {
    if (!user || !configured) {
      setStatus('local-only');
      setBadgeAwards([]);
      return;
    }

    if (inFlightRef.current) {
      trailingQueuedRef.current = true;
      return;
    }

    inFlightRef.current = true;
    setStatus('syncing');
    try {
      const result = await syncLocalAndCloudProgress(user.id);
      setStatus(result.status);
      setBadgeAwards(result.badgeAwards);
      setSyncError(result.error ?? null);

      if (result.needsResync || trailingQueuedRef.current) {
        trailingQueuedRef.current = false;
        inFlightRef.current = false;
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          void runSync();
        }, 250);
        return;
      }
    } finally {
      inFlightRef.current = false;
    }
  }, [user, configured]);

  useEffect(() => {
    if (!user || !configured) {
      setStatus('local-only');
      setBadgeAwards([]);
      return;
    }

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      void runSync();
    }, 800);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [
    user,
    configured,
    completedLessonIds,
    completedGuideIds,
    completedLabIds,
    projectStepProgress,
    pendingProjectResets,
    chapterTestProgress,
    runSync,
  ]);

  return { status, badgeAwards, syncError, runSync };
}
