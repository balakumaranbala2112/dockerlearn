import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Folder, Lock, Play, Star } from 'lucide-react';
import {
  ALL_LESSONS,
  CHAPTERS,
  getLessonUrl,
} from '@/data/curriculum/chapters';
import { getGitHubRepoUrl, isGitHubConfigured } from '@/config/site';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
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

export function HomePage() {
  useDocumentTitle('DockerLearn: Understand Docker Visually. Master It Practically.');

  const [demoAction, setDemoAction] = useState<MiniDemoAction>('boot');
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
    <div className="bg-background">
      {/* 1. HERO SECTION */}
      <section className="bg-background pt-10 pb-16 lg:pt-14 lg:pb-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="space-y-6 lg:col-span-5"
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
                  className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:text-brand"
                >
                  <span>Open the Build Visualizer</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {resumeLesson && (
                <div className="pt-2">
                  <Link
                    to={getLessonUrl(resumeLesson.chapterSlug, resumeLesson.slug)}
                    className="inline-flex min-h-[44px] max-w-full items-center gap-2.5 text-sm font-medium text-foreground transition-colors hover:text-brand"
                  >
                    <Play className="h-4 w-4 shrink-0 text-brand" />
                    <span className="truncate">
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
              className="lg:col-span-7"
            >
              <DockerArchitectureSvg autoPlay loop stepIntervalMs={3000} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. HORIZONTAL STRIP: DOCKERFILE -> IMAGE -> CONTAINER */}
      <section className="bg-background py-20 lg:py-24">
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

          <div className="mt-14 grid grid-cols-1 items-start gap-10 lg:grid-cols-11 lg:gap-6">
            {/* Step 1: Dockerfile */}
            <div className="lg:col-span-3">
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
            <div className="flex flex-col items-center justify-center gap-1 py-2 lg:mt-16 lg:col-span-1">
              <span className="font-mono text-xs font-semibold text-brand">docker build</span>
              <ArrowRight className="h-5 w-5 rotate-90 text-brand lg:rotate-0" />
            </div>

            {/* Step 2: Image */}
            <div className="lg:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ch-03">
                  02 · Sealed Stack
                </span>
                <span className="font-mono text-xs text-muted-foreground">Image</span>
              </div>
              <h3 className="type-h3 mt-2 text-foreground">Locked read-only layers</h3>
              <ul className="mt-4 space-y-2.5">
                <li className="flex items-center justify-between py-1 font-mono text-sm text-foreground">
                  <span>app code · 4 MB</span>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                </li>
                <li className="flex items-center justify-between py-1 font-mono text-sm text-foreground">
                  <span>dependencies · 38 MB</span>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                </li>
                <li className="flex items-center justify-between py-1 font-mono text-sm text-foreground">
                  <span>node:20-alpine · 50 MB</span>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                </li>
              </ul>
            </div>

            {/* Arrow 2 -> 3 */}
            <div className="flex flex-col items-center justify-center gap-1 py-2 lg:mt-16 lg:col-span-1">
              <span className="font-mono text-xs font-semibold text-brand">docker run</span>
              <ArrowRight className="h-5 w-5 rotate-90 text-brand lg:rotate-0" />
            </div>

            {/* Step 3: Container */}
            <div className="lg:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ch-05">
                  03 · Live Crate
                </span>
                <span className="font-mono text-xs text-muted-foreground">Container</span>
              </div>
              <h3 className="type-h3 mt-2 text-foreground">Isolated running process</h3>
              <div className="mt-4 space-y-2.5">
                <p className="font-mono text-sm font-semibold text-brand">
                  + thin writable lid (PID 1)
                </p>
                <p className="text-base leading-relaxed text-prose">
                  Own filesystem view, private network port, and memory/CPU caps on the host kernel.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 3. CURRICULUM ROUTE GRID (9 CHAPTERS) */}
      <section className="bg-background py-24 lg:py-28">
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
                Follow the sequential route from why containers exist to hardened production
                stacks, or jump straight to the topic you need today.
              </p>
            </div>
            <Link
              to="/docs"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-sm font-semibold text-brand hover:underline"
            >
              <span>Browse all 74 lessons</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ol className="mt-14 grid grid-cols-1 gap-x-12 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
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
                      {chapter.lessons.length} lessons
                    </span>
                    <Link
                      to={target}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
                    >
                      <span>Start chapter</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 4. ONE LIVE MINI DEMO: WRITABLE CONTAINER LID */}
      <section className="bg-background py-20 lg:py-24">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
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
                        'flex min-h-[44px] w-full items-center justify-between px-1 py-2.5 text-left text-sm transition-colors cursor-pointer',
                        active
                          ? 'font-semibold text-brand'
                          : 'font-medium text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <span>{item.label}</span>
                      <ArrowRight className={cn('h-4 w-4 shrink-0', active ? 'text-brand' : 'opacity-40')} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-xl bg-code-bg px-4 py-3 font-mono text-xs text-foreground overflow-x-auto">
                $ {activeDemo.command}
              </div>

              <p className="text-base leading-relaxed text-prose">{activeDemo.caption}</p>

              {/* Visual Crate Layer State */}
              <div className="space-y-4">
                <motion.div
                  key={demoAction}
                  initial={{ opacity: 0.4, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-2 py-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-brand">
                      Thin Writable Layer (Disposable)
                    </span>
                    <span className="font-mono text-xs text-brand">{activeDemo.statusText}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 font-mono text-sm text-foreground">
                    {activeDemo.writableFiles.map((file) => (
                      <span key={file}>{file}</span>
                    ))}
                  </div>
                </motion.div>

                <div className="flex items-center justify-between gap-4 py-2">
                  <div>
                    <div className="font-mono text-sm font-semibold text-foreground">
                      node-app:1.0 (Read-only base image stack)
                    </div>
                    <div className="mt-0.5 text-sm text-muted-foreground">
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
      <section className="bg-background py-20 lg:py-24">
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

          <div className="mt-14 grid grid-cols-1 gap-x-12 gap-y-12 md:grid-cols-2">
            {WORKSPACE_SHOWCASE.map((tool) => (
              <div key={tool.title} className="flex flex-col justify-between">
                <div className="space-y-2.5">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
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
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* 6. GITHUB STAR CALL TO ACTION */}
      <section className="bg-background py-20 lg:py-24">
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
                className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:text-brand"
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
