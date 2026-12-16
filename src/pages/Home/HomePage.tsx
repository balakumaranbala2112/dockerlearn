import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  Code2,
  Cpu,
  Layers,
  Network,
  Play,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { PageContainer } from '@/components/layout/PageContainer';
import { MiniArchitecturePreview } from '@/components/diagrams/MiniArchitecturePreview';
import { ChapterMotif } from '@/components/documentation/ChapterMotif';
import {
  ALL_LESSONS,
  CHAPTERS,
  TOTAL_CHAPTERS,
  TOTAL_LESSONS,
  getLessonUrl,
} from '@/data/curriculum/chapters';
import { getChapterTheme } from '@/lib/chapterThemes';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const ROADMAP_STAGES = [
  {
    stage: 'Stage 01',
    title: 'Foundations & Image Internals',
    chapters: 'Chapters 01 – 03',
    accent: 'var(--ch-01)',
    subtle: 'var(--ch-01-subtle)',
    description:
      'Learn why containers replaced fragile host setups, how dockerd and containerd run workloads, and how OverlayFS image layers and BuildKit caching work.',
    icon: Layers,
    target: getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug),
  },
  {
    stage: 'Stage 02',
    title: 'Runtime, Networking & Persistence',
    chapters: 'Chapters 04 – 06',
    accent: 'var(--ch-05)',
    subtle: 'var(--ch-05-subtle)',
    description:
      'Trace Linux namespaces, cgroups, veth pairs, embedded 127.0.0.11 DNS, and persistent Docker volumes versus bind mounts.',
    icon: Network,
    target: getLessonUrl(CHAPTERS[3].slug, CHAPTERS[3].lessons[0].slug),
  },
  {
    stage: 'Stage 03',
    title: 'Compose, Hardening & Production',
    chapters: 'Chapters 07 – 09',
    accent: 'var(--ch-08)',
    subtle: 'var(--ch-08-subtle)',
    description:
      'Orchestrate multi-service stacks with Compose, drop Linux capabilities, scan for CVEs, and deploy behind reverse proxies on AWS EC2.',
    icon: ShieldCheck,
    target: getLessonUrl(CHAPTERS[6].slug, CHAPTERS[6].lessons[0].slug),
  },
];

const FEATURED_DIAGRAMS = [
  {
    title: 'Docker Engine Execution Stack',
    chapter: 'Chapter 02 · Topic 11',
    accent: 'var(--ch-02)',
    description:
      'Inspect how a single docker run CLI call flows across the REST API, dockerd, containerd, runc, and kernel namespaces.',
    nodes: ['Docker CLI', 'dockerd', 'containerd', 'runc'],
    to: '/architecture?diagram=docker-architecture',
  },
  {
    title: 'Virtual Machine vs Container Isolation',
    chapter: 'Chapter 01 · Topic 06',
    accent: 'var(--ch-01)',
    description:
      'Compare Type-1/Type-2 hypervisors and full guest OS kernels against host-shared Linux namespaces and cgroups.',
    nodes: ['Host Kernel', 'Namespaces', 'cgroups', 'Guest OS'],
    to: '/architecture?diagram=container-vs-vm',
  },
  {
    title: 'User-Defined Bridge & DNS Lookup',
    chapter: 'Chapter 05 · Topic 42',
    accent: 'var(--ch-05)',
    description:
      'Follow a packet from an API container through 127.0.0.11 DNS resolution and veth pairs to a database container.',
    nodes: ['API veth0', '127.0.0.11 DNS', 'br-app', 'DB Container'],
    to: '/architecture?diagram=docker-networking',
  },
];

const LEARNING_PATHS = [
  {
    id: 'beginner',
    title: 'Absolute Beginner',
    badge: 'Start Here · Zero Prerequisites',
    accent: 'var(--ch-01)',
    description:
      'Build rock-solid mental models from day one: why containers beat VMs, how images run, and launching your first Nginx container.',
    stops: [
      { label: 'Ch 01 · Why Docker Exists', to: '/docs/why-docker-exists/life-before-docker' },
      { label: 'Ch 02 · Docker Fundamentals', to: '/docs/docker-fundamentals/docker-architecture' },
      { label: 'Lab 01 · Your First Nginx Container', to: '/projects' },
      { label: 'Simulated Terminal Sandbox', to: '/tools/terminal' },
    ],
  },
  {
    id: 'mern',
    title: 'MERN Developer',
    badge: 'Full-Stack Web Apps',
    accent: 'var(--ch-07)',
    description:
      'Dockerize Node.js and React cleanly, wire Express to MongoDB over bridge DNS, and serve same-origin HTTPS via Nginx.',
    stops: [
      { label: 'Ch 03 · Caching & Multi-Stage Builds', to: '/docs/docker-images/image-layer-caching' },
      { label: 'Ch 06 · MongoDB Persistent Volumes', to: '/docs/docker-volumes-and-storage/mongodb-persistent-storage' },
      { label: 'Ch 09 · Dockerized MERN Stack', to: '/docs/production-docker/dockerized-mern-architecture' },
      { label: 'Dockerfile Builder (Node / React)', to: '/tools/dockerfile-builder' },
    ],
  },
  {
    id: 'devops',
    title: 'DevOps & Production',
    badge: 'Hardening, CI/CD & Cloud',
    accent: 'var(--ch-08)',
    description:
      'Lock down capabilities and secrets, scan SBOMs in CI, reverse proxy with TLS, monitor metrics, and drain traffic gracefully.',
    stops: [
      { label: 'Ch 08 · Linux Capabilities & Secrets', to: '/docs/docker-security/linux-capabilities' },
      { label: 'Ch 09 · AWS EC2 & GitHub Actions', to: '/docs/production-docker/docker-deployment-on-aws-ec2' },
      { label: 'Break-It / Fix-It Challenges', to: '/challenges' },
      { label: 'Printable CLI Cheat Sheet', to: '/cheatsheet' },
    ],
  },
];

const PRACTICAL_PROJECTS = [
  { num: '01', title: 'Running your first Nginx container', stack: ['Nginx', 'Port Mapping'] },
  { num: '02', title: 'Dockerizing a Node.js application', stack: ['Node.js', 'Layer Caching'] },
  { num: '03', title: 'Dockerizing a React application', stack: ['Vite / React', 'Static Nginx'] },
  { num: '04', title: 'Connecting Node.js with MongoDB', stack: ['Bridge DNS', 'Volumes'] },
  { num: '05', title: 'Dockerizing a MERN application', stack: ['Full Stack', 'Reverse Proxy'] },
  { num: '06', title: 'Docker Compose', stack: ['compose.yaml', 'Healthchecks'] },
  { num: '07', title: 'Multistage builds', stack: ['Builder Stage', 'Distroless'] },
  { num: '08', title: 'Production deployment on AWS EC2', stack: ['AWS EC2', 'TLS & Logging'] },
];

export function HomePage() {
  useDocumentTitle('DockerLearn — Understand Docker Visually. Master It Practically.');
  const completedLessonIds = useLearningStore((s) => s.completedLessonIds);
  const recentlyViewed = useLearningStore((s) => s.recentlyViewed);
  const xp = useLearningStore((s) => s.xp);
  const completedCount = completedLessonIds.length;
  const progressPercent = Math.round((completedCount / TOTAL_LESSONS) * 100);
  const firstLessonUrl = getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug);

  const lastVisitedLesson =
    recentlyViewed.length > 0
      ? ALL_LESSONS.find((l) => l.id === recentlyViewed[0].lessonId)
      : undefined;
  const nextUncompletedLesson =
    ALL_LESSONS.find((l) => !completedLessonIds.includes(l.id)) ?? ALL_LESSONS[0];
  const resumeLesson = lastVisitedLesson ?? (completedCount > 0 ? nextUncompletedLesson : undefined);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-border bg-surface/50">
        <PageContainer className="py-12 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 rounded-md border border-brand/25 bg-brand-subtle px-3 py-1 text-xs font-semibold text-brand">
                <span className="h-2 w-2 rounded-full bg-brand" />
                <span>Understand Docker Visually. Master It Practically.</span>
              </div>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:leading-[1.08]">
                Understand Docker. Visually.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-prose sm:text-lg">
                From your first container to production deployments, learn Docker through
                interactive diagrams, real-world examples and practical explanations.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild variant="brand" size="lg">
                  <Link to={firstLessonUrl}>
                    Start Learning
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link to="/architecture">
                    <Boxes className="h-4 w-4" />
                    Explore Architecture
                  </Link>
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-border pt-6 sm:grid-cols-4">
                <div>
                  <div className="font-mono text-2xl font-bold text-foreground">
                    {TOTAL_CHAPTERS}
                  </div>
                  <div className="text-xs text-muted-foreground">Structured Chapters</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-foreground">
                    {TOTAL_LESSONS}
                  </div>
                  <div className="text-xs text-muted-foreground">Diagram Topics</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-foreground">8</div>
                  <div className="text-xs text-muted-foreground">Practical Projects</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-brand">
                    {progressPercent}%
                  </div>
                  <div className="text-xs text-muted-foreground">Your Progress</div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.06 }}
              className="lg:col-span-5"
            >
              <MiniArchitecturePreview />
            </motion.div>
          </div>

          {resumeLesson && (
            <div className="mt-8 flex flex-col justify-between gap-4 rounded-xl border border-brand/30 bg-background/95 p-4 shadow-2xs sm:flex-row sm:items-center">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
                  <Play className="h-3.5 w-3.5" />
                  <span>Continue Where You Left Off</span>
                  <span className="font-mono text-muted-foreground font-normal">
                    · {completedCount}/{TOTAL_LESSONS} done · {xp} XP
                  </span>
                </div>
                <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                  Ch {resumeLesson.chapterNumber} · {String(resumeLesson.number).padStart(2, '0')}.{' '}
                  {resumeLesson.title}
                </p>
              </div>
              <Button asChild variant="brand" size="sm" className="shrink-0">
                <Link to={getLessonUrl(resumeLesson.chapterSlug, resumeLesson.slug)}>
                  Resume Lesson
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          )}
        </PageContainer>
      </section>

      {/* Curated Learning Paths */}
      <section className="border-b border-border">
        <PageContainer className="py-12">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
                Curated Learning Paths
              </p>
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                Pick the track matching your goal
              </h2>
            </div>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
            >
              Explore Builders &amp; Simulated Terminal
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {LEARNING_PATHS.map((path) => (
              <Card
                key={path.id}
                className="flex flex-col justify-between border-t-4"
                style={{ borderTopColor: path.accent }}
              >
                <CardHeader className="pb-3">
                  <div className="mb-1">
                    <Badge variant="outline" className="font-mono text-xs">
                      {path.badge}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg">{path.title}</CardTitle>
                  <CardDescription className="text-sm leading-relaxed text-prose">
                    {path.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 border-t border-border pt-3">
                  {path.stops.map((stop) => (
                    <Link
                      key={stop.label}
                      to={stop.to}
                      className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-accent transition-colors"
                    >
                      <span className="truncate">{stop.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Platform Introduction */}
      <section className="border-b border-border">
        <PageContainer className="py-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-3 lg:col-span-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
                Teaching Philosophy
              </p>
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                Don&apos;t just memorize flags. See the system underneath.
              </h2>
              <p className="text-base leading-relaxed text-prose">
                Docker feels magical until a container exits with code 137, a volume drops
                permissions, or two services fail to resolve over DNS. DockerLearn separates
                simplified mental models from real kernel and daemon behavior.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
              <Card className="border-t-2" style={{ borderTopColor: 'var(--ch-01)' }}>
                <CardHeader className="pb-2">
                  <Cpu className="mb-2 h-5 w-5 text-brand" />
                  <CardTitle className="text-base">Internals First</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm text-prose">
                    Trace namespaces, cgroups, OverlayFS layers, and iptables rules step by step
                    instead of treating containers as black boxes.
                  </CardDescription>
                </CardContent>
              </Card>
              <Card className="border-t-2" style={{ borderTopColor: 'var(--ch-05)' }}>
                <CardHeader className="pb-2">
                  <Terminal className="mb-2 h-5 w-5 text-success" />
                  <CardTitle className="text-base">CLI to Production</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm text-prose">
                    Connect every concept directly to verified commands, Dockerfiles, Compose
                    specs, and hardened EC2 deployment topologies.
                  </CardDescription>
                </CardContent>
              </Card>
              <Card className="border-t-2" style={{ borderTopColor: 'var(--ch-03)' }}>
                <CardHeader className="pb-2">
                  <BookOpen className="mb-2 h-5 w-5" style={{ color: 'var(--ch-03)' }} />
                  <CardTitle className="text-base">Self-Paced Tracking</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm text-prose">
                    Bookmark lessons, mark topics complete, and track chapter mastery directly in
                    your browser with zero account friction.
                  </CardDescription>
                </CardContent>
              </Card>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Learning Roadmap Overview */}
      <section className="border-b border-border bg-surface/40">
        <PageContainer className="py-14">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
                Learning Roadmap
              </p>
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                From zero container experience to production systems
              </h2>
            </div>
            <Link
              to="/docs"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
            >
              Open full documentation
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {ROADMAP_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <Card key={stage.stage} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="mb-2 flex items-center justify-between">
                      <span
                        className="rounded-md px-2.5 py-0.5 font-mono text-xs font-semibold"
                        style={{ backgroundColor: stage.subtle, color: stage.accent }}
                      >
                        {stage.stage}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {stage.chapters}
                      </span>
                    </div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Icon className="h-4 w-4 shrink-0" style={{ color: stage.accent }} />
                      {stage.title}
                    </CardTitle>
                    <CardDescription className="pt-1 text-sm leading-relaxed text-prose">
                      {stage.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Link
                      to={stage.target}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                      style={{ color: stage.accent }}
                    >
                      Start this stage
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* 9 Chapter Cards */}
      <section className="border-b border-border">
        <PageContainer className="py-14">
          <div className="mb-8 space-y-1.5">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
              Complete Curriculum
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              9 Chapters · 74 Core Topics
            </h2>
            <p className="max-w-2xl text-base text-prose">
              Every chapter carries its own focus area—building sequentially from foundational
              motivation to kernel isolation, networking, and production security.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CHAPTERS.map((chapter) => {
              const firstTopic = chapter.lessons[0];
              const chapterTheme = getChapterTheme(chapter.number);
              return (
                <Card
                  key={chapter.id}
                  className="flex flex-col justify-between border-t-4 transition-all hover:shadow-sm"
                  style={{ borderTopColor: chapterTheme.accentVar }}
                >
                  <CardHeader className="pb-3">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span
                          className="inline-block font-mono text-xs font-bold uppercase tracking-wider"
                          style={{ color: chapterTheme.accentVar }}
                        >
                          CHAPTER {chapter.number}
                        </span>
                        <CardTitle className="text-lg">{chapter.shortTitle}</CardTitle>
                      </div>
                      <ChapterMotif chapterNumber={chapter.number} className="h-12 w-12" />
                    </div>
                    <div className="mb-2">
                      <Badge variant="outline" className="text-xs">
                        {chapter.level} · {chapter.lessons.length} topics
                      </Badge>
                    </div>
                    <CardDescription className="text-sm leading-relaxed text-prose">
                      {chapter.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <ul className="space-y-2 border-t border-border pt-3">
                      {chapter.lessons.slice(0, 3).map((lesson) => (
                        <li key={lesson.id}>
                          <Link
                            to={getLessonUrl(chapter.slug, lesson.slug)}
                            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <span className="font-mono text-xs font-medium text-muted-foreground">
                              {String(lesson.number).padStart(2, '0')}
                            </span>
                            <span className="truncate font-medium">{lesson.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>

                    <Link
                      to={getLessonUrl(chapter.slug, firstTopic.slug)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                      style={{ color: chapterTheme.accentVar }}
                    >
                      Explore Chapter {chapter.number}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* Featured Interactive Architecture Diagrams */}
      <section className="border-b border-border bg-surface/40">
        <PageContainer className="py-14">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
                Visual Architecture Lab
              </p>
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                Featured Architecture Diagrams
              </h2>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/architecture">
                Open Interactive Lab
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {FEATURED_DIAGRAMS.map((diagram) => (
              <Card key={diagram.title} className="flex flex-col justify-between">
                <CardHeader>
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{ color: diagram.accent }}
                  >
                    {diagram.chapter}
                  </span>
                  <CardTitle className="text-base">{diagram.title}</CardTitle>
                  <CardDescription className="text-sm leading-relaxed text-prose">
                    {diagram.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-md border border-border bg-diagram-grid p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {diagram.nodes.map((node, i) => (
                        <span key={node} className="inline-flex items-center gap-1.5">
                          <span className="rounded border border-border bg-background px-2 py-1 font-mono text-xs font-medium text-foreground">
                            {node}
                          </span>
                          {i < diagram.nodes.length - 1 && (
                            <span className="text-xs text-muted-foreground">→</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                  <Link
                    to={diagram.to}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                    style={{ color: diagram.accent }}
                  >
                    Inspect diagram
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Learning Statistics & Progress Summary */}
      <section className="border-b border-border">
        <PageContainer className="py-12">
          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-2 lg:col-span-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Learning Telemetry</span>
                </div>
                <h3 className="font-display text-xl font-bold tracking-tight">
                  Track every chapter and lesson locally
                </h3>
                <p className="text-sm leading-relaxed text-prose">
                  Your completed lessons, bookmarks, and recently viewed topics persist automatically
                  in browser LocalStorage.
                </p>
              </div>
              <div className="space-y-4 lg:col-span-7">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">Curriculum Completion</span>
                  <span className="font-mono text-muted-foreground">
                    {completedCount} / {TOTAL_LESSONS} lessons ({progressPercent}%)
                  </span>
                </div>
                <Progress value={progressPercent} className="h-2.5" />
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-muted-foreground">
                    All 9 chapters and 74 topics are unlocked in any order.
                  </span>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/progress">View Progress Dashboard</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Practical Projects Section */}
      <section>
        <PageContainer className="py-14">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
                Applied Engineering
              </p>
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                8 Practical Projects
              </h2>
              <p className="text-base text-prose">
                Apply container internals to real-world stacks—from a single Nginx process to AWS
                EC2 production deployments.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/projects">
                <Code2 className="h-3.5 w-3.5" />
                View All Projects
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PRACTICAL_PROJECTS.map((project) => (
              <Link
                key={project.num}
                to="/projects"
                className="group rounded-lg border border-border bg-card p-4 transition-colors hover:border-foreground/25"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-brand">
                    PROJECT {project.num}
                  </span>
                  <Play className="h-3.5 w-3.5 text-muted-foreground group-hover:text-brand transition-colors" />
                </div>
                <h3 className="text-sm font-semibold text-foreground leading-snug">
                  {project.title}
                </h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.stack.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </PageContainer>
      </section>
    </div>
  );
}
