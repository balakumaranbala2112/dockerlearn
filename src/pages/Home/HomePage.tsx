import { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Box, Layers, Lock, Play, Star } from 'lucide-react';
import {
  ALL_LESSONS,
  CHAPTERS,
  getLessonUrl,
} from '@/data/curriculum/chapters';
import { getGitHubRepoUrl, isGitHubConfigured } from '@/config/site';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useScene3DCapability } from '@/hooks/useScene3DCapability';
import { ScrollReveal } from '@/components/motion/MotionPrimitives';
import { WebGLSafeBoundary } from '@/components/three/WebGLSafeBoundary';
import { cn } from '@/lib/utils';

const LazyHeroCrateScene3D = lazy(() =>
  import('@/components/three/HeroCrateScene3D').then((m) => ({
    default: m.HeroCrateScene3D,
  }))
);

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
    caption: 'Docker places one thin empty writable crate lid on top of the locked image layers.',
    writableFiles: ['/tmp/app.pid'],
    statusText: 'Running · 0 KB written',
    layerNote: 'Read-only layers stay untouched on disk and can serve 20 more containers.',
  },
  write: {
    label: '2. Write runtime data',
    command: 'echo "order_42" >> /app/runtime.log',
    caption: 'New files land only inside the thin writable top layer (Copy-on-Write).',
    writableFiles: ['/tmp/app.pid', '/app/runtime.log (14 KB)'],
    statusText: 'Running · 14 KB in writable lid',
    layerNote: 'Your base node-app:1.0 image remains immutable (locked).',
  },
  replace: {
    label: '3. Remove & start fresh',
    command: 'docker rm -f api && docker run -d --name api node-app:1.0',
    caption: 'Removing a container discards only its thin writable lid. Your image starts clean again.',
    writableFiles: ['/tmp/app.pid'],
    statusText: 'Recreated · 0 KB carried over',
    layerNote: 'That is why databases need Docker volumes: to live outside the disposable top lid.',
  },
};

const WORKSPACE_SHOWCASE = [
  {
    tag: 'Generator',
    title: 'Dockerfile & Compose Builder',
    description:
      'Pick Node.js, Python, Go, Rust, or Java, toggle non-root security and multi-stage builds, and compare Naive vs Optimized output.',
    to: '/tools/dockerfile-builder',
    cta: 'Open builder',
  },
  {
    tag: 'Simulator',
    title: 'Layer Cache Simulator',
    description:
      'Drag Dockerfile lines up and down to see why copying package manifests before source code saves minutes on every build.',
    to: '/tools/cache-simulator',
    cta: 'Simulate cache',
  },
  {
    tag: 'Sandbox',
    title: 'Simulated Docker Terminal',
    description:
      'Type docker run, ps, logs, network, and volume commands in your browser while containers appear live beside the prompt.',
    to: '/tools/terminal',
    cta: 'Launch terminal',
  },
  {
    tag: 'Guided Practice',
    title: '8 Practical Projects & Fix-It Labs',
    description:
      'Walk step-by-step from your first Nginx container to MERN multi-stage Compose stacks and AWS EC2 production hardening.',
    to: '/projects',
    cta: 'Browse projects',
  },
];

function HeroCrateIllustration() {
  return (
    <figure aria-label="Layered shipping crate diagram showing read-only image layers under a writable container layer" className="w-full">
      <svg viewBox="0 0 560 400" className="h-auto w-full select-none" role="img">
        {/* Left bracket enclosing Read-Only Layers */}
        <path
          d="M 52 132 L 38 132 L 38 308 L 52 308"
          fill="none"
          stroke="var(--muted-foreground)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <text
          x="26"
          y="214"
          textAnchor="middle"
          fill="var(--muted-foreground)"
          fontSize="14"
          fontFamily="var(--font-sans)"
          fontWeight="600"
          transform="rotate(-90 26 214)"
        >
          Read-only image
        </text>

        {/* Top Thin Dashed Container Layer */}
        <rect
          x="74"
          y="36"
          width="310"
          height="58"
          rx="10"
          fill="var(--brand-subtle)"
          stroke="var(--brand)"
          strokeWidth="2"
          strokeDasharray="6 5"
        />
        <text
          x="96"
          y="62"
          fill="var(--brand)"
          fontSize="14"
          fontFamily="var(--font-mono)"
          fontWeight="600"
        >
          container writable layer
        </text>
        <text
          x="96"
          y="82"
          fill="var(--prose)"
          fontSize="14"
          fontFamily="var(--font-sans)"
        >
          Changes, logs &amp; temp files
        </text>

        {/* Right leader callout for Container layer */}
        <line x1="384" y1="65" x2="416" y2="65" stroke="var(--brand)" strokeWidth="1.5" />
        <circle cx="416" cy="65" r="3.5" fill="var(--brand)" />
        <text x="428" y="61" fill="var(--foreground)" fontSize="14" fontWeight="600" fontFamily="var(--font-sans)">
          Read / Write
        </text>
        <text x="428" y="79" fill="var(--muted-foreground)" fontSize="14" fontFamily="var(--font-sans)">
          Private per crate
        </text>

        {/* Layer 3: App Source */}
        <g>
          <rect
            x="74"
            y="122"
            width="310"
            height="54"
            rx="10"
            fill="var(--surface-elevated)"
            stroke="var(--ch-03)"
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />
          <text x="96" y="147" fill="var(--foreground)" fontSize="14" fontFamily="var(--font-mono)" fontWeight="600">
            COPY dist/ /app
          </text>
          <text x="96" y="165" fill="var(--muted-foreground)" fontSize="14" fontFamily="var(--font-sans)">
            4.2 MB · Layer 3
          </text>
          <circle cx="358" cy="149" r="12" fill="var(--ch-03-subtle)" />
          <g transform="translate(351, 141)" stroke="var(--ch-03)" strokeWidth="1.6" fill="none">
            <rect x="2" y="7" width="10" height="7" rx="1.5" />
            <path d="M4.5 7V4.5a2.5 2.5 0 0 1 5 0V7" />
          </g>
        </g>

        {/* Layer 2: Dependencies */}
        <g>
          <rect
            x="74"
            y="188"
            width="310"
            height="54"
            rx="10"
            fill="var(--surface-elevated)"
            stroke="var(--ch-02)"
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />
          <text x="96" y="213" fill="var(--foreground)" fontSize="14" fontFamily="var(--font-mono)" fontWeight="600">
            RUN npm ci --omit=dev
          </text>
          <text x="96" y="231" fill="var(--muted-foreground)" fontSize="14" fontFamily="var(--font-sans)">
            38.0 MB · Layer 2
          </text>
          <circle cx="358" cy="215" r="12" fill="var(--ch-02-subtle)" />
          <g transform="translate(351, 207)" stroke="var(--ch-02)" strokeWidth="1.6" fill="none">
            <rect x="2" y="7" width="10" height="7" rx="1.5" />
            <path d="M4.5 7V4.5a2.5 2.5 0 0 1 5 0V7" />
          </g>
        </g>

        {/* Layer 1: Base Runtime */}
        <g>
          <rect
            x="74"
            y="254"
            width="310"
            height="54"
            rx="10"
            fill="var(--surface-elevated)"
            stroke="var(--ch-04)"
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />
          <text x="96" y="279" fill="var(--foreground)" fontSize="14" fontFamily="var(--font-mono)" fontWeight="600">
            FROM node:20-alpine
          </text>
          <text x="96" y="297" fill="var(--muted-foreground)" fontSize="14" fontFamily="var(--font-sans)">
            49.6 MB · Base Layer
          </text>
          <circle cx="358" cy="281" r="12" fill="var(--ch-04-subtle)" />
          <g transform="translate(351, 273)" stroke="var(--ch-04)" strokeWidth="1.6" fill="none">
            <rect x="2" y="7" width="10" height="7" rx="1.5" />
            <path d="M4.5 7V4.5a2.5 2.5 0 0 1 5 0V7" />
          </g>
        </g>

        {/* Right leader for Image Layers */}
        <path
          d="M 396 142 L 410 142 L 410 292 L 396 292"
          fill="none"
          stroke="var(--muted-foreground)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line x1="410" y1="217" x2="424" y2="217" stroke="var(--muted-foreground)" strokeWidth="1.5" />
        <text x="432" y="213" fill="var(--foreground)" fontSize="14" fontWeight="600" fontFamily="var(--font-sans)">
          Cached &amp; shared
        </text>
        <text x="432" y="231" fill="var(--muted-foreground)" fontSize="14" fontFamily="var(--font-sans)">
          Immutable on disk
        </text>

        {/* Host Linux Kernel Deck at Bottom */}
        <rect
          x="56"
          y="334"
          width="346"
          height="42"
          rx="8"
          fill="var(--surface)"
        />
        <text
          x="229"
          y="360"
          textAnchor="middle"
          fill="var(--foreground)"
          fontSize="14"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          Shared Host Linux Kernel (no guest OS boot)
        </text>
      </svg>
    </figure>
  );
}

export function HomePage() {
  useDocumentTitle('DockerLearn: Understand Docker Visually. Master It Practically.');

  const [demoAction, setDemoAction] = useState<MiniDemoAction>('boot');
  const [heroMode, setHeroMode] = useState<'3d' | '2d'>('3d');
  const { canRender3D } = useScene3DCapability();
  const completedLessonIds = useLearningStore((s) => s.completedLessonIds);
  const recentlyViewed = useLearningStore((s) => s.recentlyViewed);
  const completedCount = completedLessonIds.length;

  const firstLessonUrl = getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug);
  const lastVisitedLesson =
    recentlyViewed.length > 0
      ? ALL_LESSONS.find((l) => l.id === recentlyViewed[0].lessonId)
      : undefined;
  const nextUncompletedLesson =
    ALL_LESSONS.find((l) => !completedLessonIds.includes(l.id)) ?? ALL_LESSONS[0];
  const resumeLesson = lastVisitedLesson ?? (completedCount > 0 ? nextUncompletedLesson : undefined);

  const activeDemo = MINI_DEMO_STATES[demoAction];
  const repoUrl = getGitHubRepoUrl();
  const githubConfigured = isGitHubConfigured();

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="bg-background py-20 lg:py-32">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="space-y-6 lg:col-span-6"
            >
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
                Visual Docker Curriculum · 9 Chapters · 74 Topics
              </p>

              <h1 className="type-display text-foreground">
                Understand Docker. Visually.
              </h1>

              <p className="lesson-prose text-prose">
                Picture software packaged like a standardized shipping crate sitting on locked
                cargo layers. Learn Docker from zero experience through clear diagrams, hands-on
                builders, and practical production walkthroughs.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={firstLessonUrl}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90"
                >
                  <span>Start Lesson 1</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/tools/visualizer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-surface px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
                >
                  <span>Open the Build Visualizer</span>
                </Link>
              </div>

              {resumeLesson && (
                <div className="pt-4">
                  <Link
                    to={getLessonUrl(resumeLesson.chapterSlug, resumeLesson.slug)}
                    className="inline-flex min-h-[44px] max-w-full items-center gap-3 rounded-2xl bg-surface px-4 py-2.5 transition-colors hover:bg-accent"
                  >
                    <Play className="h-4 w-4 shrink-0 text-brand" />
                    <span className="truncate text-sm text-foreground">
                      <span className="font-semibold text-brand">Continue:</span>{' '}
                      Ch {resumeLesson.chapterNumber} · {resumeLesson.title}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="space-y-3 lg:col-span-6"
            >
              {canRender3D && (
                <div className="flex justify-end">
                  <div role="group" aria-label="Hero visualization mode" className="inline-flex rounded-full bg-surface p-1">
                    <button
                      type="button"
                      onClick={() => setHeroMode('3d')}
                      aria-pressed={heroMode === '3d'}
                      className={cn(
                        'inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                        heroMode === '3d' ? 'bg-brand text-brand-foreground' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Box className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>3D Scene</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroMode('2d')}
                      aria-pressed={heroMode === '2d'}
                      className={cn(
                        'inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                        heroMode === '2d' ? 'bg-brand text-brand-foreground' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>2D Diagram</span>
                    </button>
                  </div>
                </div>
              )}

              {canRender3D && heroMode === '3d' ? (
                <WebGLSafeBoundary fallback={<HeroCrateIllustration />}>
                  <Suspense fallback={<HeroCrateIllustration />}>
                    <LazyHeroCrateScene3D />
                  </Suspense>
                </WebGLSafeBoundary>
              ) : (
                <HeroCrateIllustration />
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. HORIZONTAL ILLUSTRATED STRIP: DOCKERFILE -> IMAGE -> CONTAINER */}
      <section className="bg-surface py-24 lg:py-32">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
              The Core Mental Model
            </p>
            <h2 className="type-h1 text-foreground">
              From recipe to crate in three moves
            </h2>
            <p className="lesson-prose text-prose">
              Once you separate the build recipe, the stacked read-only artifact, and the live
              isolated crate, every Docker command clicks into place.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-11 lg:items-center">
            {/* Step 1: Dockerfile */}
            <div className="rounded-2xl bg-surface-elevated p-6 lg:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
                  01 · Recipe
                </span>
                <span className="font-mono text-xs text-muted-foreground">Dockerfile</span>
              </div>
              <h3 className="type-h3 mt-2 text-foreground">Plain-text steps</h3>
              <pre className="mt-4 overflow-x-auto rounded-xl bg-code-bg p-3.5 font-mono text-xs leading-relaxed text-prose">
                {`FROM node:20-alpine\nCOPY package*.json .\nRUN npm ci\nCOPY . .\nCMD ["node", "server.js"]`}
              </pre>
            </div>

            {/* Arrow 1 -> 2 */}
            <div className="flex flex-col items-center justify-center gap-1 py-2 lg:col-span-1">
              <span className="font-mono text-xs font-semibold text-brand">docker build</span>
              <ArrowRight className="h-5 w-5 rotate-90 text-brand lg:rotate-0" />
            </div>

            {/* Step 2: Image */}
            <div className="rounded-2xl bg-surface-elevated p-6 lg:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ch-03">
                  02 · Sealed Stack
                </span>
                <span className="font-mono text-xs text-muted-foreground">Image</span>
              </div>
              <h3 className="type-h3 mt-2 text-foreground">Locked read-only layers</h3>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between rounded-lg bg-surface px-3 py-2 font-mono text-xs text-foreground">
                  <span>app code · 4 MB</span>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <div className="flex items-center justify-between rounded-lg bg-surface px-3 py-2 font-mono text-xs text-foreground">
                  <span>dependencies · 38 MB</span>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <div className="flex items-center justify-between rounded-lg bg-surface px-3 py-2 font-mono text-xs text-foreground">
                  <span>node:20-alpine · 50 MB</span>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>
            </div>

            {/* Arrow 2 -> 3 */}
            <div className="flex flex-col items-center justify-center gap-1 py-2 lg:col-span-1">
              <span className="font-mono text-xs font-semibold text-brand">docker run</span>
              <ArrowRight className="h-5 w-5 rotate-90 text-brand lg:rotate-0" />
            </div>

            {/* Step 3: Container */}
            <div className="rounded-2xl bg-surface-elevated p-6 lg:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ch-05">
                  03 · Live Crate
                </span>
                <span className="font-mono text-xs text-muted-foreground">Container</span>
              </div>
              <h3 className="type-h3 mt-2 text-foreground">Isolated running process</h3>
              <div className="mt-4 space-y-2">
                <div className="rounded-lg bg-brand-subtle px-3 py-2 font-mono text-xs font-semibold text-brand">
                  + thin writable lid (PID 1)
                </div>
                <div className="rounded-lg bg-surface px-3 py-2 text-xs text-prose">
                  Own filesystem view, private network port, and memory/CPU caps on the host kernel.
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 3. HORIZONTAL ROUTE MAP OF ALL 9 CHAPTERS */}
      <section className="bg-background py-24 lg:py-32">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
                Curriculum Route
              </p>
              <h2 className="type-h1 text-foreground">
                Nine chapters from first principles to EC2
              </h2>
              <p className="lesson-prose text-prose">
                Follow the sequential route horizontally from why containers exist to hardened
                production stacks, or jump directly to the topic you need today.
              </p>
            </div>
            <Link
              to="/docs"
              className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              <span>Browse all 74 lessons</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Horizontal Route Track on md+; clean staggered stops on mobile */}
          <div className="mt-12 overflow-x-auto pb-4 docs-scrollbar">
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:flex lg:min-w-[1180px] lg:items-stretch lg:gap-4">
              {CHAPTERS.map((chapter, idx) => {
                const chapterAccent = `var(--ch-${chapter.number})`;
                const chapterSubtle = `var(--ch-${chapter.number}-subtle)`;
                const target = getLessonUrl(chapter.slug, chapter.lessons[0].slug);

                return (
                  <li key={chapter.id} className="lg:flex-1 lg:min-w-[190px]">
                    <Link
                      to={target}
                      className="group flex h-full flex-col justify-between rounded-2xl bg-surface p-5 transition-colors hover:bg-accent"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="inline-flex h-7 items-center rounded-full px-2.5 font-mono text-xs font-semibold"
                            style={{ backgroundColor: chapterSubtle, color: chapterAccent }}
                          >
                            Ch {chapter.number}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {idx + 1}/9
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold leading-snug text-foreground group-hover:text-brand transition-colors">
                          {chapter.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {chapter.description}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between text-xs font-medium text-foreground">
                        <span className="font-mono text-muted-foreground">
                          {chapter.lessons.length} topics
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-brand transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* 4. ONE LIVE MINI DEMO: WRITABLE CONTAINER LID */}
      <section className="bg-surface py-24 lg:py-32">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
                Interactive Concept Check
              </p>
              <h2 className="type-h1 text-foreground">
                See why containers lose unsaved files
              </h2>
              <p className="lesson-prose text-prose">
                Click through the three moments of a container lifecycle to watch how Docker isolates
                writes in the thin top layer without touching your image below.
              </p>

              <div className="flex flex-col gap-2.5 pt-2">
                {(['boot', 'write', 'replace'] as const).map((key) => {
                  const item = MINI_DEMO_STATES[key];
                  const active = demoAction === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setDemoAction(key)}
                      className={cn(
                        'flex min-h-[44px] w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer',
                        active
                          ? 'bg-brand text-brand-foreground'
                          : 'bg-surface-elevated text-foreground hover:bg-accent'
                      )}
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 opacity-80" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl bg-surface-elevated p-6 sm:p-8 lg:col-span-7">
              <div className="rounded-xl bg-code-bg px-4 py-3 font-mono text-xs text-foreground overflow-x-auto">
                $ {activeDemo.command}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-prose">{activeDemo.caption}</p>

              {/* Visual Crate Layer State */}
              <div className="mt-6 space-y-3">
                <motion.div
                  key={demoAction}
                  initial={{ opacity: 0.4, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-2xl bg-brand-subtle p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-brand">
                      Thin Writable Layer (Disposable)
                    </span>
                    <span className="font-mono text-xs text-brand">{activeDemo.statusText}</span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {activeDemo.writableFiles.map((file) => (
                      <span
                        key={file}
                        className="rounded-md bg-background/85 px-2.5 py-1 font-mono text-xs text-foreground"
                      >
                        {file}
                      </span>
                    ))}
                  </div>
                </motion.div>

                <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3">
                  <div>
                    <div className="font-mono text-xs font-semibold text-foreground">
                      node-app:1.0 (Read-only base image stack)
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {activeDemo.layerNote}
                    </div>
                  </div>
                  <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 5. TOOLS SHOWCASE */}
      <section className="bg-background py-24 lg:py-32">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
                Hands-On Playground
              </p>
              <h2 className="type-h1 text-foreground">
                Practice right inside the documentation
              </h2>
            </div>
            <Link
              to="/tools"
              className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              <span>Open Playground</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {WORKSPACE_SHOWCASE.map((tool) => (
              <Link
                key={tool.title}
                to={tool.to}
                className="group flex flex-col justify-between rounded-2xl bg-surface p-7 transition-colors hover:bg-accent"
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
                    {tool.tag}
                  </span>
                  <h3 className="type-h3 text-foreground group-hover:text-brand transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-prose">{tool.description}</p>
                </div>

                <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand">
                  <span>{tool.cta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* 6. GITHUB STAR CALL TO ACTION */}
      <section className="bg-surface py-24 lg:py-28">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-6">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
              Open Source Curriculum
            </p>
            <h2 className="type-h1 text-foreground">
              Built for developers who want the mental model, not just flags.
            </h2>
            <p className="lesson-prose text-prose">
              Every diagram, lesson, command breakdown, and guided project is open to read with
              zero login gates. If DockerLearn helped clarify how containers work under the hood,
              leave a star or suggest an edit on GitHub.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={githubConfigured ? repoUrl : '#github-config'}
                target={githubConfigured ? '_blank' : undefined}
                rel={githubConfigured ? 'noreferrer' : undefined}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90"
              >
                <Star className="h-4 w-4" />
                <span>Star on GitHub</span>
              </a>
              <Link
                to={firstLessonUrl}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-surface-elevated px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
              >
                <span>Begin Chapter 01</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
