import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Folder,
  GitPullRequest,
  Lock,
  Play,
  Star,
} from 'lucide-react';
import { ALL_LESSONS, CHAPTERS, getLessonUrl } from '@/data/curriculum/chapters';
import { NEWCOMER_STAGES, isOnboardingStageComplete } from '@/data/onboarding/stages';
import { GUIDED_PROJECTS } from '@/data/projects';
import { SITE_CONFIG, getGitHubRepoUrl, isGitHubConfigured } from '@/config/site';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatStarCount, useGitHubStars } from '@/hooks/useGitHubStars';
import { ScrollReveal } from '@/components/motion/MotionPrimitives';
import { DockerArchitectureSvg } from '@/components/illustrations/diagrams/DockerArchitectureSvg';
import { cn } from '@/lib/utils';

type MiniDemoAction = 'boot' | 'write' | 'replace';

const MINI_DEMO_STATES: Record<
  MiniDemoAction,
  {
    label: string;
    command: string;
    caption: string;
    writableFiles: string[];
    statusText: string;
    layerNote: string;
  }
> = {
  boot: {
    label: '1. Start container',
    command: 'docker run -d --name api node-app:1.0',
    caption: 'Docker mounts one thin empty writable layer on top of your locked image stack.',
    writableFiles: ['/tmp/app.pid'],
    statusText: 'Running · 0 KB written',
    layerNote: 'Read-only layers stay untouched on disk and can serve 20 more containers.',
  },
  write: {
    label: '2. Write runtime data',
    command: 'echo "order_42" >> /app/runtime.log',
    caption: 'New files land only inside the thin writable top layer (Copy-on-Write).',
    writableFiles: ['/tmp/app.pid', '/app/runtime.log (14 KB)'],
    statusText: 'Running · 14 KB in writable layer',
    layerNote: 'Your base node-app:1.0 image remains immutable (locked).',
  },
  replace: {
    label: '3. Remove & start fresh',
    command: 'docker rm -f api && docker run -d --name api node-app:1.0',
    caption: 'Removing a container discards only its thin writable layer. Your image starts clean.',
    writableFiles: ['/tmp/app.pid'],
    statusText: 'Recreated · 0 KB carried over',
    layerNote: 'That is why databases use Docker volumes outside the disposable writable layer.',
  },
};

const DEVELOPER_TOOLS = [
  {
    tag: 'Generator',
    title: 'Dockerfile & Compose Builder',
    description:
      'Pick Node.js, Python, Go, Rust, Java, PHP, or ASP.NET Core, compare Naive vs Optimized multi-stage builds, and inspect every line.',
    to: '/tools/dockerfile-builder',
    cta: 'Open builder',
  },
  {
    tag: 'Visualizer',
    title: 'Build, Network & Volume Visualizer',
    description:
      'Step through docker build cache hits, Copy-on-Write layers, NAT packet routing, bridge DNS, and Compose startup order.',
    to: '/tools/visualizer',
    cta: 'Launch visualizer',
  },
  {
    tag: 'Sandbox',
    title: 'Simulated Docker CLI Terminal',
    description:
      'Practice run, ps, logs, network, and volume commands safely in your browser while containers appear live beside the terminal.',
    to: '/tools/terminal',
    cta: 'Try simulated CLI',
  },
  {
    tag: 'Diagnostics',
    title: 'Break-It / Fix-It Challenges',
    description:
      'Read container crash logs, fix broken ports, caching layers, and Compose race conditions with live config validation.',
    to: '/challenges',
    cta: 'Solve incidents',
  },
  {
    tag: 'Playbooks',
    title: 'OS Install & Engineering Guides',
    description:
      'Step-by-step installation for Windows WSL2, macOS, and Linux, Hello World internals, multi-arch Buildx, and troubleshooting.',
    to: '/guides',
    cta: 'Browse guides',
  },
  {
    tag: 'Lookup',
    title: '138-Command CLI Reference',
    description:
      'Searchable command cards with explained flags, realistic terminal samples, and instant two-column A4 PDF cheat sheet export.',
    to: '/commands',
    cta: 'Explore commands',
  },
];

export function HomePage() {
  useDocumentTitle('DockerLearn: Understand Docker. Visually.');

  const [demoAction, setDemoAction] = useState<MiniDemoAction>('boot');
  const completedLessonIds = useLearningStore((s) => s.completedLessonIds);
  const completedGuideIds = useLearningStore((s) => s.completedGuideIds);
  const completedLabIds = useLearningStore((s) => s.completedLabIds);
  const recentlyViewed = useLearningStore((s) => s.recentlyViewed);
  const completedCount = completedLessonIds.length;

  const { starCount, loading: starsLoading } = useGitHubStars();

  const firstLessonUrl = getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug);
  const lastVisitedLesson =
    recentlyViewed.length > 0
      ? ALL_LESSONS.find((l) => l.id === recentlyViewed[0].lessonId)
      : undefined;
  const nextUncompletedLesson =
    ALL_LESSONS.find((l) => !completedLessonIds.includes(l.id)) ?? ALL_LESSONS[0];
  const resumeLesson = lastVisitedLesson ?? (completedCount > 0 ? nextUncompletedLesson : undefined);

  const stageStatuses = NEWCOMER_STAGES.map((stage) => ({
    stage,
    done: isOnboardingStageComplete(stage, {
      completedLessonIds,
      completedGuideIds,
      completedLabIds,
    }),
  }));
  const completedStagesCount = stageStatuses.filter((s) => s.done).length;
  const nextRecommendedStage =
    stageStatuses.find((s) => !s.done)?.stage ?? NEWCOMER_STAGES[0];

  const activeDemo = MINI_DEMO_STATES[demoAction];
  const repoUrl = getGitHubRepoUrl();
  const githubConfigured = isGitHubConfigured();

  return (
    <div className="bg-background">
      {/* 1. HERO */}
      <section className="bg-background pt-10 pb-16 lg:pt-14 lg:pb-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="min-w-0 space-y-6 lg:col-span-5"
            >
              <p className="font-mono text-[13px] font-semibold uppercase tracking-widest text-brand">
                {SITE_CONFIG.name} · Interactive Engineering Curriculum
              </p>

              <h1 className="type-display text-foreground">
                Understand Docker. Visually.
              </h1>

              <p className="lesson-prose text-prose">
                Learn Docker from the fundamentals to production through interactive diagrams,
                hands-on projects and practical engineering lessons.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={firstLessonUrl}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90"
                >
                  <span>Start Learning</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/projects"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-surface px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
                >
                  <span>Explore Projects</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 font-mono text-[13px] text-muted-foreground">
                <div>
                  <span className="font-semibold text-foreground">{CHAPTERS.length}</span> chapters
                </div>
                <div>
                  <span className="font-semibold text-foreground">{ALL_LESSONS.length}</span> visual lessons
                </div>
                <div>
                  <span className="font-semibold text-foreground">{GUIDED_PROJECTS.length}</span> guided projects
                </div>
                <div>
                  <span className="font-semibold text-foreground">138</span> CLI commands
                </div>
              </dl>

              {resumeLesson && (
                <div>
                  <Link
                    to={getLessonUrl(resumeLesson.chapterSlug, resumeLesson.slug)}
                    className="inline-flex min-h-[44px] max-w-full items-center gap-2.5 text-sm font-medium text-foreground transition-colors hover:text-brand"
                  >
                    <Play className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span className="truncate">
                      <span className="font-semibold text-brand">Continue:</span> Ch{' '}
                      {resumeLesson.chapterNumber} · {resumeLesson.title}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="min-w-0 rounded-2xl bg-surface/55 p-4 sm:p-5 lg:col-span-7"
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="font-mono text-[13px] font-medium text-muted-foreground">
                  Docker Engine Architecture (Click any component)
                </span>
                <Link
                  to="/architecture"
                  className="text-[13px] font-semibold text-brand hover:underline"
                >
                  Open Architecture Lab
                </Link>
              </div>
              <DockerArchitectureSvg autoPlay loop stepIntervalMs={3000} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. START HERE / NEWCOMER JOURNEY */}
      <section id="start-here" className="bg-surface/45 py-20 lg:py-24">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-widest text-brand">
                Start Here · 10-Stage Newcomer Path
              </p>
              <h2 className="type-h1 text-foreground">
                New to Docker? Follow these 10 steps in order
              </h2>
              <p className="lesson-prose text-prose">
                No account needed. Start from what containers solve, install Docker on your OS,
                run your first container, and progress cleanly through production deployments.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <span className="font-mono text-[13px] text-muted-foreground">
                {completedStagesCount}/{NEWCOMER_STAGES.length} stages completed
              </span>
              <Link
                to={nextRecommendedStage.to}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
              >
                <span>
                  Next: Stage {nextRecommendedStage.number} · {nextRecommendedStage.title}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <ol className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {stageStatuses.map(({ stage, done }) => {
              const isNext = stage.number === nextRecommendedStage.number;
              return (
                <li
                  key={stage.id}
                  className={cn(
                    'flex flex-col justify-between rounded-2xl p-5 transition-colors',
                    isNext
                      ? 'bg-background ring-2 ring-brand/45'
                      : 'bg-background/85 hover:bg-background'
                  )}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] font-semibold text-brand">
                        Stage {String(stage.number).padStart(2, '0')}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[13px] text-muted-foreground">
                        {done ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                            <span className="text-success">Done</span>
                          </>
                        ) : (
                          <span>~{stage.estimatedMinutes} min</span>
                        )}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-bold text-foreground">
                      {stage.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-prose">
                      {stage.whatYouWillLearn}
                    </p>
                    <p className="text-[13px] leading-relaxed text-muted-foreground">
                      <strong className="font-medium text-foreground/85">Why it matters: </strong>
                      {stage.whyItMatters}
                    </p>
                  </div>

                  <div className="mt-4 pt-2">
                    <Link
                      to={stage.to}
                      className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
                    >
                      <span>{done ? 'Review stage' : isNext ? 'Recommended next' : stage.ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </ScrollReveal>
      </section>

      {/* 3. INTERACTIVE LEARNING FEATURES (LIVE CONTAINER LAYER DEMO) */}
      <section className="bg-background py-20 lg:py-24">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            <div className="min-w-0 space-y-5 lg:col-span-5">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-widest text-brand">
                Interactive Learning
              </p>
              <h2 className="type-h1 text-foreground">
                See why containers lose unsaved files
              </h2>
              <p className="lesson-prose text-prose">
                Click through the three lifecycle moments below to watch how Docker isolates writes
                inside a disposable writable layer without touching your image layers underneath.
              </p>

              <div className="flex flex-col gap-2 pt-2">
                {(['boot', 'write', 'replace'] as const).map((key) => {
                  const item = MINI_DEMO_STATES[key];
                  const active = demoAction === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setDemoAction(key)}
                      className={cn(
                        'flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors cursor-pointer',
                        active
                          ? 'bg-surface font-semibold text-brand'
                          : 'font-medium text-muted-foreground hover:bg-surface/60 hover:text-foreground'
                      )}
                    >
                      <span>{item.label}</span>
                      <ArrowRight className={cn('h-4 w-4 shrink-0', active ? 'text-brand' : 'opacity-40')} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="min-w-0 space-y-5 rounded-2xl bg-surface/60 p-4 sm:p-6 lg:col-span-7">
              <div className="overflow-x-auto rounded-xl bg-code-bg px-4 py-3 font-mono text-[13px] text-foreground">
                $ {activeDemo.command}
              </div>

              <p className="text-base leading-relaxed text-prose">{activeDemo.caption}</p>

              <div className="space-y-4">
                <motion.div
                  key={demoAction}
                  initial={{ opacity: 0.4, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-2 rounded-xl bg-background p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[13px] font-semibold text-brand">
                      Thin Writable Layer (Disposable)
                    </span>
                    <span className="font-mono text-[13px] text-brand">{activeDemo.statusText}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 font-mono text-sm text-foreground">
                    {activeDemo.writableFiles.map((file) => (
                      <span key={file} className="rounded bg-surface px-2.5 py-1">
                        {file}
                      </span>
                    ))}
                  </div>
                </motion.div>

                <div className="flex items-center justify-between gap-4 rounded-xl bg-background p-4">
                  <div>
                    <div className="font-mono text-sm font-semibold text-foreground">
                      node-app:1.0 (Read-only base image stack)
                    </div>
                    <div className="mt-0.5 text-sm text-muted-foreground">
                      {activeDemo.layerNote}
                    </div>
                  </div>
                  <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 4. CURRICULUM OVERVIEW */}
      <section className="bg-surface/45 py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-widest text-brand">
                Curriculum Overview
              </p>
              <h2 className="type-h1 text-foreground">
                Nine chapters from first principles to production
              </h2>
              <p className="lesson-prose text-prose">
                Every chapter follows one continuous learning arc: why the concept exists, visual
                architecture, practical commands, and common mistakes.
              </p>
            </div>
            <Link
              to="/docs"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              <span>Browse all {ALL_LESSONS.length} lessons</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <ol className="mt-14 grid grid-cols-1 gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {CHAPTERS.map((chapter) => {
              const chapterAccent = `var(--ch-${chapter.number})`;
              const target = getLessonUrl(chapter.slug, chapter.lessons[0].slug);

              return (
                <li key={chapter.id} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <Folder
                        className="h-5 w-5 shrink-0"
                        style={{ color: chapterAccent }}
                        aria-hidden="true"
                      />
                      <span
                        className="font-display text-3xl font-bold tracking-tight"
                        style={{ color: chapterAccent }}
                      >
                        {chapter.number}
                      </span>
                    </div>

                    <h3 className="mt-3 text-[20px] font-semibold leading-snug text-foreground">
                      <Link to={target} className="transition-colors hover:text-brand">
                        {chapter.shortTitle}
                      </Link>
                    </h3>

                    <p className="mt-2 line-clamp-2 text-[16px] leading-[1.6] text-prose">
                      {chapter.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-4">
                    <span className="text-sm text-muted-foreground">
                      {chapter.lessons.length} lessons · {chapter.level}
                    </span>
                    <Link
                      to={target}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
                    >
                      <span>Open chapter</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 5. VISUAL LEARNING EXPERIENCE */}
      <section className="bg-background py-20 lg:py-24">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-widest text-brand">
                Visual Learning Experience
              </p>
              <h2 className="type-h1 text-foreground">
                From Dockerfile recipe to running container
              </h2>
              <p className="lesson-prose text-prose">
                Explore clean 2D technical diagrams for OverlayFS layers, virtual Ethernet pairs,
                port NAT, Compose dependencies, and CI/CD pipelines.
              </p>
            </div>
            <Link
              to="/architecture"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              <span>Explore Visual Architecture Lab</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-11 lg:gap-6">
            <div className="lg:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                  01 · Recipe
                </span>
                <span className="font-mono text-[13px] text-muted-foreground">Dockerfile</span>
              </div>
              <h3 className="type-h3 mt-2 text-foreground">Build instructions</h3>
              <pre className="mt-4 overflow-x-auto rounded-xl bg-code-bg p-3.5 font-mono text-[13px] leading-relaxed text-prose">
                {`FROM node:22-alpine\nCOPY package*.json .\nRUN npm ci\nCOPY . .\nCMD ["node", "server.js"]`}
              </pre>
            </div>

            <div className="flex flex-col items-center justify-center gap-1 py-2 lg:mt-16 lg:col-span-1">
              <span className="font-mono text-[13px] font-semibold text-brand">docker build</span>
              <ArrowRight className="h-5 w-5 rotate-90 text-brand lg:rotate-0" aria-hidden="true" />
            </div>

            <div className="lg:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-ch-03">
                  02 · Immutable Image
                </span>
                <span className="font-mono text-[13px] text-muted-foreground">OCI Layers</span>
              </div>
              <h3 className="type-h3 mt-2 text-foreground">Read-only filesystem</h3>
              <ul className="mt-4 space-y-2.5">
                <li className="flex items-center justify-between rounded-lg bg-surface px-3 py-2 font-mono text-sm text-foreground">
                  <span>app code · 4 MB</span>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </li>
                <li className="flex items-center justify-between rounded-lg bg-surface px-3 py-2 font-mono text-sm text-foreground">
                  <span>dependencies · 38 MB</span>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </li>
                <li className="flex items-center justify-between rounded-lg bg-surface px-3 py-2 font-mono text-sm text-foreground">
                  <span>node:22-alpine · 50 MB</span>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </li>
              </ul>
            </div>

            <div className="flex flex-col items-center justify-center gap-1 py-2 lg:mt-16 lg:col-span-1">
              <span className="font-mono text-[13px] font-semibold text-brand">docker run</span>
              <ArrowRight className="h-5 w-5 rotate-90 text-brand lg:rotate-0" aria-hidden="true" />
            </div>

            <div className="lg:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-ch-05">
                  03 · Running Container
                </span>
                <span className="font-mono text-[13px] text-muted-foreground">PID 1</span>
              </div>
              <h3 className="type-h3 mt-2 text-foreground">Isolated runtime state</h3>
              <div className="mt-4 space-y-2.5 rounded-xl bg-surface p-4">
                <p className="font-mono text-sm font-semibold text-brand">
                  + thin writable layer
                </p>
                <p className="text-sm leading-relaxed text-prose">
                  Own filesystem mount, virtual Ethernet interface, and CPU/RAM limits on the shared
                  Linux kernel.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 6. GUIDED PROJECTS */}
      <section className="bg-surface/45 py-20 lg:py-24">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-widest text-brand">
                Hands-On Engineering Labs
              </p>
              <h2 className="type-h1 text-foreground">
                8 Guided Projects with stage-by-stage architecture
              </h2>
              <p className="lesson-prose text-prose">
                Watch your container topology evolve one command at a time, inspect expected output,
                and solve realistic failures with checkpoint verification.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              <span>Open all 8 projects</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {GUIDED_PROJECTS.slice(0, 4).map((project) => (
              <div
                key={project.id}
                className="flex flex-col justify-between rounded-2xl bg-background p-6"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-[13px]">
                    <span className="font-semibold text-brand">Project {project.number}</span>
                    <span className="text-muted-foreground">{project.level}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">
                    {project.title}
                  </h3>
                  <p className="line-clamp-3 text-sm leading-relaxed text-prose">
                    {project.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between text-[13px]">
                  <span className="font-mono text-muted-foreground">
                    {project.steps.length} steps · ~{project.estimatedMinutes}m
                  </span>
                  <Link
                    to={`/projects?project=${project.id}`}
                    className="font-semibold text-brand hover:underline"
                  >
                    Start lab
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* 7. DEVELOPER TOOLS */}
      <section className="bg-background py-20 lg:py-24">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-widest text-brand">
                Developer Workspace
              </p>
              <h2 className="type-h1 text-foreground">
                Tools designed for practical Docker fluency
              </h2>
            </div>
            <Link
              to="/tools"
              className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              <span>Open Playground Hub</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {DEVELOPER_TOOLS.map((tool) => (
              <div key={tool.title} className="flex flex-col justify-between">
                <div className="space-y-2.5">
                  <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                    {tool.tag}
                  </span>
                  <h3 className="type-h3 text-foreground">
                    <Link to={tool.to} className="transition-colors hover:text-brand">
                      {tool.title}
                    </Link>
                  </h3>
                  <p className="text-[16px] leading-[1.6] text-prose">{tool.description}</p>
                </div>

                <div className="mt-4">
                  <Link
                    to={tool.to}
                    className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand hover:underline"
                  >
                    <span>{tool.cta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* 8. GITHUB REPOSITORY / STAR & CONTRIBUTION SECTION */}
      <section className="bg-surface/45 py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-5 lg:col-span-7">
              <p className="font-mono text-[13px] font-semibold uppercase tracking-widest text-brand">
                Open Source &amp; Reviewed Contributions
              </p>
              <h2 className="type-h1 text-foreground">
                Maintained openly on GitHub with community feedback
              </h2>
              <p className="lesson-prose text-prose">
                Every diagram, lesson, and lab script lives in{' '}
                <code className="font-mono text-sm">
                  {SITE_CONFIG.githubOwner}/{SITE_CONFIG.githubRepo}
                </code>
                . Found a clearer analogy or an outdated Docker flag? Open a structured suggestion
                issue; changes go through maintainer review and automated checks before merge.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href={githubConfigured ? repoUrl : '#github-config'}
                  target={githubConfigured ? '_blank' : undefined}
                  rel={githubConfigured ? 'noreferrer' : undefined}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90"
                >
                  <Star className="h-4 w-4" aria-hidden="true" />
                  <span>Star on GitHub</span>
                  {!starsLoading && starCount !== null && (
                    <span className="rounded-full bg-black/15 px-2 py-0.5 font-mono text-[13px]">
                      {formatStarCount(starCount)}
                    </span>
                  )}
                </a>
                <a
                  href={githubConfigured ? `${repoUrl}/issues/new/choose` : '#github-config'}
                  target={githubConfigured ? '_blank' : undefined}
                  rel={githubConfigured ? 'noreferrer' : undefined}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
                >
                  <GitPullRequest className="h-4 w-4 text-brand" aria-hidden="true" />
                  <span>Suggest an improvement</span>
                </a>
              </div>
            </div>

            <div className="rounded-2xl bg-background p-6 lg:col-span-5">
              <div className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                Editorial Review Pipeline
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Production lesson pages are protected from direct anonymous edits so technical
                accuracy stays verified:
              </p>
              <ol className="mt-4 space-y-2.5 font-mono text-[13px] text-foreground">
                <li>1. Learner submits issue (bug, improvement, or new topic)</li>
                <li>2. Maintainer verifies command against official Docker docs</li>
                <li>3. Pull request runs typecheck, 138-command parity, &amp; E2E tests</li>
                <li>4. Reviewed merge triggers automated production deployment</li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FINAL CTA */}
      <section className="bg-background py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-5">
            <h2 className="type-h1 text-foreground">
              Ready to see how containers really work?
            </h2>
            <p className="lesson-prose text-prose">
              Start at Lesson 1 with zero prerequisites, install Docker on your machine, or jump
              straight into the visual labs.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                to={firstLessonUrl}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90"
              >
                <span>Start Learning</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/guides?guide=install-docker"
                className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:text-brand"
              >
                <span>Install Docker on Your OS</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
