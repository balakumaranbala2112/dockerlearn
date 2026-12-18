export interface OnboardingStage {
  number: number;
  id: string;
  title: string;
  whatYouWillLearn: string;
  whyItMatters: string;
  estimatedMinutes: number;
  to: string;
  ctaLabel: string;
  /** Completion rule inputs evaluated against learning state */
  lessonIds?: string[];
  guideId?: string;
  projectIds?: string[];
}

export const NEWCOMER_STAGES: OnboardingStage[] = [
  {
    number: 1,
    id: 'stage-01-understand',
    title: 'Understand Docker',
    whatYouWillLearn: 'Why software breaks across machines and how containers share one kernel cleanly.',
    whyItMatters: 'Gives you the mental model before you memorize a single flag.',
    estimatedMinutes: 15,
    to: '/docs/why-docker-exists/life-before-docker',
    ctaLabel: 'Start Stage 1',
    lessonIds: ['lesson-01', 'lesson-06', 'lesson-10'],
  },
  {
    number: 2,
    id: 'stage-02-install',
    title: 'Install Docker',
    whatYouWillLearn: 'Set up Docker on Windows WSL2, macOS Apple Silicon/Intel, Ubuntu, Debian, or Fedora.',
    whyItMatters: 'A clean daemon and permissions setup avoids 90% of day-one installation errors.',
    estimatedMinutes: 10,
    to: '/guides?guide=install-docker',
    ctaLabel: 'Install Guide',
    guideId: 'install-docker',
  },
  {
    number: 3,
    id: 'stage-03-hello-world',
    title: 'Run Hello World',
    whatYouWillLearn: 'Trace docker version, pull, images, run hello-world, and ps -a end to end.',
    whyItMatters: 'Connects every CLI step to what the daemon, registry, and containerd actually do.',
    estimatedMinutes: 8,
    to: '/guides?guide=hello-world',
    ctaLabel: 'Run Hello World',
    guideId: 'hello-world',
  },
  {
    number: 4,
    id: 'stage-04-images',
    title: 'Understand Docker Images',
    whatYouWillLearn: 'Write Dockerfiles, optimize layer caching, and trim bloat with multi-stage builds.',
    whyItMatters: 'Clean layer ordering makes CI builds 10x faster and production images 80% smaller.',
    estimatedMinutes: 25,
    to: '/docs/docker-images/dockerfile-anatomy',
    ctaLabel: 'Explore Images',
    lessonIds: ['lesson-19', 'lesson-21', 'lesson-22'],
  },
  {
    number: 5,
    id: 'stage-05-containers',
    title: 'Understand Containers',
    whatYouWillLearn: 'Manage creation, lifecycle signals, isolated filesystems, logs, and resource limits.',
    whyItMatters: 'Explains why PID 1 signals, OOM kills, and disposable writable layers behave as they do.',
    estimatedMinutes: 25,
    to: '/docs/docker-containers/container-creation-flow',
    ctaLabel: 'Explore Containers',
    lessonIds: ['lesson-28', 'lesson-29', 'lesson-30'],
  },
  {
    number: 6,
    id: 'stage-06-networking',
    title: 'Learn Docker Networking',
    whatYouWillLearn: 'Connect services on custom bridge networks using 127.0.0.11 DNS and port NAT.',
    whyItMatters: 'Fixes the classic localhost connection-refused mistake between containers.',
    estimatedMinutes: 25,
    to: '/docs/docker-networking/docker-networking-architecture',
    ctaLabel: 'Explore Networking',
    lessonIds: ['lesson-36', 'lesson-38', 'lesson-39', 'lesson-42'],
  },
  {
    number: 7,
    id: 'stage-07-volumes',
    title: 'Learn Docker Volumes',
    whatYouWillLearn: 'Persist database state safely across container removals and run clean backups.',
    whyItMatters: 'Prevents wiping out PostgreSQL or MongoDB data during routine upgrades.',
    estimatedMinutes: 20,
    to: '/docs/docker-volumes-and-storage/docker-volumes',
    ctaLabel: 'Explore Volumes',
    lessonIds: ['lesson-46', 'lesson-47', 'lesson-50'],
  },
  {
    number: 8,
    id: 'stage-08-compose',
    title: 'Learn Docker Compose',
    whatYouWillLearn: 'Orchestrate multi-container stacks declaratively with healthchecks and env config.',
    whyItMatters: 'Replaces error-prone manual shell scripts with one reproducible compose.yaml.',
    estimatedMinutes: 25,
    to: '/docs/docker-compose/why-docker-compose-exists',
    ctaLabel: 'Explore Compose',
    lessonIds: ['lesson-53', 'lesson-55', 'lesson-56'],
  },
  {
    number: 9,
    id: 'stage-09-project',
    title: 'Build a Complete Application',
    whatYouWillLearn: 'Ship full multi-service apps visually stage by stage across networks and storage.',
    whyItMatters: 'Turns conceptual knowledge into working multi-tier architectures you can explain.',
    estimatedMinutes: 35,
    to: '/projects',
    ctaLabel: 'Open Projects',
    projectIds: ['lab-01', 'lab-04'],
  },
  {
    number: 10,
    id: 'stage-10-production',
    title: 'Learn Production Docker',
    whatYouWillLearn: 'Harden containers, configure reverse proxies, build CI/CD pipelines, and deploy safely.',
    whyItMatters: 'Prepares you to run reliable, audited workloads on real Linux servers.',
    estimatedMinutes: 35,
    to: '/docs/production-docker/production-docker-architecture',
    ctaLabel: 'Explore Production',
    lessonIds: ['lesson-67', 'lesson-68', 'lesson-69'],
  },
];

export function isOnboardingStageComplete(
  stage: OnboardingStage,
  state: {
    completedLessonIds: string[];
    completedGuideIds?: string[];
    completedLabIds: string[];
  }
): boolean {
  if (stage.guideId) {
    return Boolean(state.completedGuideIds?.includes(stage.guideId));
  }
  if (stage.projectIds && stage.projectIds.length > 0) {
    return stage.projectIds.some((id) => state.completedLabIds.includes(id));
  }
  if (stage.lessonIds && stage.lessonIds.length > 0) {
    return stage.lessonIds.some((id) => state.completedLessonIds.includes(id));
  }
  return false;
}
