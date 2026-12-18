import { CHAPTERS } from '@/data/curriculum/chapters';
import type { ChapterTestAttemptState } from '@/stores/useLearningStore';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  chapterNumber?: string;
  tier: 'locked' | 'earned' | 'gold';
  hint: string;
  accountVerified?: boolean;
  awardedAt?: string;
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

function hasChapterCompleted(chapterNumber: string, completedLessonIds: string[]): boolean {
  const ch = CHAPTERS.find((c) => c.number === chapterNumber);
  return Boolean(ch && ch.lessons.every((l) => completedLessonIds.includes(l.id)));
}

export function computeEarnedBadges(params: {
  completedLessonIds: string[];
  chapterTestProgress: Record<string, ChapterTestAttemptState>;
  xp: number;
  streakDays: number;
  completedLabIds?: string[];
  completedChallengeIds?: string[];
  completedGuideIds?: string[];
  serverAwardMap?: Record<string, string>;
}): AchievementBadge[] {
  const {
    completedLessonIds,
    chapterTestProgress,
    xp,
    completedLabIds = [],
    completedChallengeIds = [],
    completedGuideIds = [],
    serverAwardMap,
  } = params;

  const markVerified = (badge: AchievementBadge): AchievementBadge => {
    const awardedAt = serverAwardMap?.[badge.id];
    return awardedAt
      ? {
          ...badge,
          tier: badge.tier === 'locked' ? 'earned' : badge.tier,
          accountVerified: true,
          awardedAt,
        }
      : badge;
  };

  const chapterBadges: AchievementBadge[] = CHAPTERS.map((ch) => {
    const meta = CHAPTER_BADGE_META[ch.id] ?? {
      title: ch.shortTitle,
      description: ch.description,
    };
    const allLessonsDone = ch.lessons.every((l) => completedLessonIds.includes(l.id));
    const testPassed = Boolean(chapterTestProgress[ch.id]?.passed);

    const tier: AchievementBadge['tier'] =
      allLessonsDone && testPassed ? 'gold' : allLessonsDone || testPassed ? 'earned' : 'locked';

    return markVerified({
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
    });
  });

  const ch03 = hasChapterCompleted('03', completedLessonIds);
  const ch04 = hasChapterCompleted('04', completedLessonIds);
  const ch05 = hasChapterCompleted('05', completedLessonIds);
  const ch06 = hasChapterCompleted('06', completedLessonIds);
  const ch07 = hasChapterCompleted('07', completedLessonIds);
  const allLessonsComplete = completedLessonIds.length >= 74;

  const coreBadgeDefinitions: AchievementBadge[] = [
    {
      id: 'first-steps',
      title: 'First Steps',
      description: 'Complete your first DockerLearn lesson.',
      tier: completedLessonIds.length >= 1 ? 'earned' : 'locked',
      hint: `${Math.min(completedLessonIds.length, 1)}/1 lesson completed`,
    },
    {
      id: 'image-explorer',
      title: 'Image Explorer',
      description: 'Complete all 9 Docker Images lessons.',
      tier: ch03 ? 'earned' : 'locked',
      hint: ch03 ? 'Chapter 03 completed' : 'Finish Chapter 03 (Docker Images)',
    },
    {
      id: 'container-master',
      title: 'Container Master',
      description: 'Complete all 8 Docker Containers lessons.',
      tier: ch04 ? 'earned' : 'locked',
      hint: ch04 ? 'Chapter 04 completed' : 'Finish Chapter 04 (Docker Containers)',
    },
    {
      id: 'network-navigator',
      title: 'Network Navigator',
      description: 'Complete all 9 Docker Networking lessons.',
      tier: ch05 ? 'earned' : 'locked',
      hint: ch05 ? 'Chapter 05 completed' : 'Finish Chapter 05 (Docker Networking)',
    },
    {
      id: 'storage-specialist',
      title: 'Storage Specialist',
      description: 'Complete all 8 Docker Volumes and Storage lessons.',
      tier: ch06 ? 'earned' : 'locked',
      hint: ch06 ? 'Chapter 06 completed' : 'Finish Chapter 06 (Volumes & Storage)',
    },
    {
      id: 'compose-builder',
      title: 'Compose Builder',
      description: 'Complete all 8 Docker Compose lessons.',
      tier: ch07 ? 'earned' : 'locked',
      hint: ch07 ? 'Chapter 07 completed' : 'Finish Chapter 07 (Docker Compose)',
    },
    {
      id: 'troubleshooter',
      title: 'Troubleshooter',
      description: 'Solve Fix-It challenges or complete troubleshooting playbooks.',
      tier: completedChallengeIds.length >= 1 || completedGuideIds.length >= 2 ? 'earned' : 'locked',
      hint: `${completedChallengeIds.length} challenges · ${completedGuideIds.length} guides`,
    },
    {
      id: 'project-builder',
      title: 'Project Builder',
      description: 'Complete a guided hands-on Docker architecture project.',
      tier: completedLabIds.length >= 1 ? 'earned' : 'locked',
      hint: `${completedLabIds.length}/8 projects completed`,
    },
    {
      id: 'docker-graduate',
      title: 'Docker Graduate',
      description: 'Complete the entire 74-lesson DockerLearn curriculum.',
      tier: allLessonsComplete ? 'gold' : 'locked',
      hint: `${completedLessonIds.length}/74 lessons completed`,
    },
    {
      id: 'milestone-xp-500',
      title: 'Docker Practitioner',
      description: 'Practice across lessons, labs, and assessments (500+ XP).',
      tier: xp >= 500 ? 'earned' : 'locked',
      hint: `${xp}/500 practice points`,
    },
  ];
  const coreBadges: AchievementBadge[] = coreBadgeDefinitions.map(markVerified);

  return [...coreBadges, ...chapterBadges];
}
