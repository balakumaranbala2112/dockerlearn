import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Folder,
  GitPullRequest,
  Play,
  Star,
} from 'lucide-react';
import { ALL_LESSONS, CHAPTERS, getLessonUrl } from '@/data/curriculum/chapters';
import { GUIDED_PROJECTS, getProjectUrl } from '@/data/projects';
import { SITE_CONFIG, getGitHubRepoUrl, isGitHubConfigured } from '@/config/site';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildOrganizationAndWebsiteJsonLd } from '@/lib/seoSchemas';
import { formatStarCount, useGitHubStars } from '@/hooks/useGitHubStars';
import { ScrollReveal, StaggerContainer, StaggerItem } from '@/components/motion/MotionPrimitives';
import { DockerArchitectureSvg } from '@/components/illustrations/diagrams/DockerArchitectureSvg';
import { DockerfileToContainerFlowSvg } from '@/components/illustrations/DockerfileToContainerFlowSvg';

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
  useDocumentTitle(
    'DockerLearn: Understand Docker. Visually.',
    'Learn Docker from fundamentals to production through interactive 2D architecture diagrams, 74 visual lessons, 8 guided projects, and 138 CLI commands.',
    {
      canonicalPath: '/',
      ogType: 'website',
      jsonLd: buildOrganizationAndWebsiteJsonLd(),
    },
  );
  const completedLessonIds = useLearningStore((s) => s.completedLessonIds);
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

  const repoUrl = getGitHubRepoUrl();
  const githubConfigured = isGitHubConfigured();

  return (
    <div className="bg-background">
      {/* 1. HERO */}
      <section className="bg-background pt-10 pb-16 lg:pt-14 lg:pb-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <ScrollReveal y={10} className="min-w-0 space-y-6 lg:col-span-5">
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

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 font-mono text-[13px] text-muted-foreground">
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
              </div>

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
            </ScrollReveal>

            <ScrollReveal y={12} delay={0.06} className="min-w-0 rounded-3xl bg-surface/60 p-4 sm:p-6 lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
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
              <DockerArchitectureSvg autoPlay loop stepIntervalMs={2600} />
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 2. CURRICULUM OVERVIEW */}
      <section className="bg-surface/45 py-20 lg:py-24">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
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

          <StaggerContainer className="mt-14">
            <ol className="grid grid-cols-1 gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {CHAPTERS.map((chapter) => {
                const chapterAccent = `var(--ch-${chapter.number})`;
                const target = getLessonUrl(chapter.slug, chapter.lessons[0].slug);

                return (
                  <li key={chapter.id} className="flex flex-col justify-between">
                    <StaggerItem className="flex h-full flex-col justify-between">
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
                    </StaggerItem>
                  </li>
                );
              })}
            </ol>
          </StaggerContainer>
        </ScrollReveal>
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

          <div className="mt-10">
            <DockerfileToContainerFlowSvg />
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

          <StaggerContainer className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {GUIDED_PROJECTS.slice(0, 4).map((project) => (
              <StaggerItem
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
                    to={getProjectUrl(project)}
                    className="font-semibold text-brand hover:underline"
                  >
                    Start lab
                  </Link>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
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

          <StaggerContainer className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {DEVELOPER_TOOLS.map((tool) => (
              <StaggerItem key={tool.title} className="flex flex-col justify-between">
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
              </StaggerItem>
            ))}
          </StaggerContainer>
        </ScrollReveal>
      </section>

      {/* 8. GITHUB REPOSITORY / STAR & CONTRIBUTION SECTION */}
      <section className="bg-surface/45 py-20 lg:py-24">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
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
        </ScrollReveal>
      </section>

      {/* 9. FINAL CTA */}
      <section className="bg-background py-20 lg:py-24">
        <ScrollReveal className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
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
                to="/guides/install-docker"
                className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:text-brand"
              >
                <span>Install Docker on Your OS</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
