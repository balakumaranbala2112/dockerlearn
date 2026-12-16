import { CHAPTERS } from '@/data/curriculum/chapters';
import type { ChapterTestAttemptState } from '@/stores/useLearningStore';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  chapterNumber?: string;
  tier: 'locked' | 'earned' | 'gold';
  hint: string;
}

const CHAPTER_BADGE_META: Record<string, { title: string; description: string }> = {
  'chapter-01': {
    title: 'Container Historian',
    description: 'Mastered why containers exist and how they differ from VMs.',
  },
  'chapter-02': {
    title: 'Engine Mechanic',
    description: 'Understands CLI, dockerd, containerd, runc, and image workflows.',
  },
  'chapter-03': {
    title: 'Layer Crafter',
    description: 'Builds fast, cached, lean multi-stage Dockerfiles.',
  },
  'chapter-04': {
    title: 'Runtime Commander',
    description: 'Controls container lifecycle, namespaces, logs, and limits.',
  },
  'chapter-05': {
    title: 'Network Architect',
    description: 'Designs bridge networks, DNS discovery, and port mappings cleanly.',
  },
  'chapter-06': {
    title: 'Storage Guardian',
    description: 'Keeps stateful data safe with named volumes, mounts, and backups.',
  },
  'chapter-07': {
    title: 'Compose Conductor',
    description: 'Orchestrates multi-service stacks with healthchecks and env files.',
  },
  'chapter-08': {
    title: 'Security Hardener',
    description: 'Applies non-root UIDs, cap_drop: ALL, BuildKit secrets, and scanning.',
  },
  'chapter-09': {
    title: 'Production Pilot',
    description: 'Deploys TLS reverse proxies, CI/CD pipelines, monitoring, and draining.',
  },
};

export function computeEarnedBadges(params: {
  completedLessonIds: string[];
  chapterTestProgress: Record<string, ChapterTestAttemptState>;
  xp: number;
  streakDays: number;
}): AchievementBadge[] {
  const { completedLessonIds, chapterTestProgress, xp, streakDays } = params;

  const chapterBadges: AchievementBadge[] = CHAPTERS.map((ch) => {
    const meta = CHAPTER_BADGE_META[ch.id] ?? {
      title: ch.shortTitle,
      description: ch.description,
    };
    const allLessonsDone = ch.lessons.every((l) => completedLessonIds.includes(l.id));
    const testPassed = Boolean(chapterTestProgress[ch.id]?.passed);

    const tier: AchievementBadge['tier'] =
      allLessonsDone && testPassed ? 'gold' : allLessonsDone || testPassed ? 'earned' : 'locked';

    return {
      id: `badge-${ch.id}`,
      title: meta.title,
      description: meta.description,
      chapterNumber: ch.number,
      tier,
      hint:
        tier === 'gold'
          ? 'Chapter lessons + Final Test passed'
          : tier === 'earned'
          ? testPassed
            ? 'Final Test passed · Complete all lessons for Gold'
            : 'Lessons done · Pass Final Test for Gold'
          : 'Complete all chapter lessons or pass the Final Test',
    };
  });

  const milestones: AchievementBadge[] = [
    {
      id: 'milestone-first-lesson',
      title: 'First Container Shipped',
      description: 'Complete your first DockerLearn lesson.',
      tier: completedLessonIds.length >= 1 ? 'earned' : 'locked',
      hint: `${Math.min(completedLessonIds.length, 1)}/1 lesson completed`,
    },
    {
      id: 'milestone-streak-3',
      title: 'Steady Momentum',
      description: 'Build a 3-day consecutive study streak.',
      tier: streakDays >= 3 ? 'earned' : 'locked',
      hint: `${Math.min(streakDays, 3)}/3 day streak`,
    },
    {
      id: 'milestone-xp-500',
      title: 'Docker Practitioner',
      description: 'Earn 500+ XP across lessons, quizzes, and chapter tests.',
      tier: xp >= 500 ? 'earned' : 'locked',
      hint: `${xp}/500 XP`,
    },
    {
      id: 'milestone-all-tests',
      title: 'Certified Stack Master',
      description: 'Pass all 9 Chapter Final Tests.',
      tier: CHAPTERS.every((c) => chapterTestProgress[c.id]?.passed) ? 'gold' : 'locked',
      hint: `${CHAPTERS.filter((c) => chapterTestProgress[c.id]?.passed).length}/9 tests passed`,
    },
  ];

  return [...chapterBadges, ...milestones];
}
