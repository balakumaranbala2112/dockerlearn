import { Link } from 'react-router-dom';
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
import {
  CHAPTERS,
  TOTAL_CHAPTERS,
  TOTAL_LESSONS,
  getLessonUrl,
} from '@/data/curriculum/chapters';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const ROADMAP_STAGES = [
  {
    stage: 'Stage 01',
    title: 'Foundations & Image Internals',
    chapters: 'Chapters 01 – 03',
    description:
      'Learn why containers replaced fragile host setups, how dockerd and containerd run workloads, and how OverlayFS image layers and BuildKit caching work.',
    icon: Layers,
    target: getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug),
  },
  {
    stage: 'Stage 02',
    title: 'Runtime, Networking & Persistence',
    chapters: 'Chapters 04 – 06',
    description:
      'Trace Linux namespaces, cgroups, veth pairs, embedded 127.0.0.11 DNS, and persistent Docker volumes versus bind mounts.',
    icon: Network,
    target: getLessonUrl(CHAPTERS[3].slug, CHAPTERS[3].lessons[0].slug),
  },
  {
    stage: 'Stage 03',
    title: 'Compose, Hardening & Production',
    chapters: 'Chapters 07 – 09',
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
    description:
      'Inspect how a single `docker run` CLI call flows across the REST API, dockerd, containerd, runc, and kernel namespaces.',
    nodes: ['Docker CLI', 'dockerd', 'containerd', 'runc'],
    to: '/architecture?diagram=docker-architecture',
  },
  {
    title: 'Virtual Machine vs Container Isolation',
    chapter: 'Chapter 01 · Topic 06',
    description:
      'Compare Type-1/Type-2 hypervisors and full guest OS kernels against host-shared Linux namespaces and cgroups.',
    nodes: ['Host Kernel', 'Namespaces', 'cgroups', 'Guest OS'],
    to: '/architecture?diagram=container-vs-vm',
  },
  {
    title: 'User-Defined Bridge & DNS Lookup',
    chapter: 'Chapter 05 · Topic 42',
    description:
      'Follow a packet from an API container through 127.0.0.11 DNS resolution and veth pairs to a database container.',
    nodes: ['API veth0', '127.0.0.11 DNS', 'br-app', 'DB Container'],
    to: getLessonUrl(CHAPTERS[4].slug, CHAPTERS[4].lessons[6].slug),
  },
];

const PRACTICAL_PROJECTS = [
  {
    num: '01',
    title: 'Running your first Nginx container',
    stack: ['Nginx', 'Port Mapping'],
  },
  {
    num: '02',
    title: 'Dockerizing a Node.js application',
    stack: ['Node.js', 'Layer Caching'],
  },
  {
    num: '03',
    title: 'Dockerizing a React application',
    stack: ['Vite / React', 'Static Nginx'],
  },
  {
    num: '04',
    title: 'Connecting Node.js with MongoDB',
    stack: ['Bridge DNS', 'Volumes'],
  },
  {
    num: '05',
    title: 'Dockerizing a MERN application',
    stack: ['Full Stack', 'Reverse Proxy'],
  },
  {
    num: '06',
    title: 'Docker Compose',
    stack: ['compose.yaml', 'Healthchecks'],
  },
  {
    num: '07',
    title: 'Multistage builds',
    stack: ['Builder Stage', 'Distroless'],
  },
  {
    num: '08',
    title: 'Production deployment on AWS EC2',
    stack: ['AWS EC2', 'TLS & Logging'],
  },
];

export function HomePage() {
  useDocumentTitle('DockerLearn — Understand Docker Visually. Master It Practically.');
  const completedCount = useLearningStore((s) => s.completedLessonIds.length);
  const progressPercent = Math.round((completedCount / TOTAL_LESSONS) * 100);
  const firstLessonUrl = getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-border bg-surface/40">
        <PageContainer className="py-12 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                <span>Understand Docker Visually. Master It Practically.</span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl lg:leading-[1.1]">
                Understand Docker. Visually.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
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
                  <div className="font-mono text-xl font-semibold text-foreground">
                    {TOTAL_CHAPTERS}
                  </div>
                  <div className="text-xs text-muted-foreground">Structured Chapters</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-semibold text-foreground">
                    {TOTAL_LESSONS}
                  </div>
                  <div className="text-xs text-muted-foreground">Diagram Topics</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-semibold text-foreground">8</div>
                  <div className="text-xs text-muted-foreground">Practical Projects</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-semibold text-brand">
                    {progressPercent}%
                  </div>
                  <div className="text-xs text-muted-foreground">Your Progress</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <MiniArchitecturePreview />
            </div>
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
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                Don&apos;t just memorize flags. See the system underneath.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Docker feels magical until a container exits with code 137, a volume drops
                permissions, or two services fail to resolve over DNS. DockerLearn separates
                simplified mental models from real kernel and daemon behavior.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
              <Card>
                <CardHeader className="pb-2">
                  <Cpu className="mb-2 h-5 w-5 text-brand" />
                  <CardTitle className="text-sm">Internals First</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-xs">
                    Trace namespaces, cgroups, OverlayFS layers, and iptables rules step by step
                    instead of treating containers as black boxes.
                  </CardDescription>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <Terminal className="mb-2 h-5 w-5 text-brand" />
                  <CardTitle className="text-sm">CLI to Production</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-xs">
                    Connect every concept directly to verified commands, Dockerfiles, Compose
                    specs, and hardened EC2 deployment topologies.
                  </CardDescription>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <BookOpen className="mb-2 h-5 w-5 text-brand" />
                  <CardTitle className="text-sm">Self-Paced Tracking</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-xs">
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
      <section className="border-b border-border bg-surface/30">
        <PageContainer className="py-14">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
                Learning Roadmap
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                From zero container experience to production systems
              </h2>
            </div>
            <Link
              to="/docs"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
            >
              Open full documentation
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {ROADMAP_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <Card key={stage.stage} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="mb-2 flex items-center justify-between">
                      <Badge variant="brand" className="font-mono">
                        {stage.stage}
                      </Badge>
                      <span className="font-mono text-xs text-muted-foreground">
                        {stage.chapters}
                      </span>
                    </div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Icon className="h-4 w-4 text-brand shrink-0" />
                      {stage.title}
                    </CardTitle>
                    <CardDescription className="pt-1 text-xs leading-relaxed">
                      {stage.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Link
                      to={stage.target}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:text-brand transition-colors"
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
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              9 Chapters · 74 Core Topics
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Every chapter builds sequentially from foundational motivation to kernel isolation,
              multi-container networking, and production security.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {CHAPTERS.map((chapter) => {
              const firstTopic = chapter.lessons[0];
              return (
                <Card
                  key={chapter.id}
                  className="flex flex-col justify-between transition-colors hover:border-foreground/25"
                >
                  <CardHeader className="pb-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-brand">
                        CHAPTER {chapter.number}
                      </span>
                      <Badge variant="outline" className="text-[11px]">
                        {chapter.level} · {chapter.lessons.length} topics
                      </Badge>
                    </div>
                    <CardTitle className="text-base">{chapter.shortTitle}</CardTitle>
                    <CardDescription className="text-xs leading-relaxed">
                      {chapter.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <ul className="space-y-1.5 border-t border-border pt-3">
                      {chapter.lessons.slice(0, 3).map((lesson) => (
                        <li key={lesson.id}>
                          <Link
                            to={getLessonUrl(chapter.slug, lesson.slug)}
                            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <span className="font-mono text-[10px] text-muted-foreground/75">
                              {String(lesson.number).padStart(2, '0')}
                            </span>
                            <span className="truncate">{lesson.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>

                    <Link
                      to={getLessonUrl(chapter.slug, firstTopic.slug)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline"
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
      <section className="border-b border-border bg-surface/30">
        <PageContainer className="py-14">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
                Visual Architecture Lab
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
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
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {diagram.chapter}
                  </span>
                  <CardTitle className="text-base">{diagram.title}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {diagram.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-md border border-border bg-diagram-grid p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {diagram.nodes.map((node, i) => (
                        <span key={node} className="inline-flex items-center gap-1.5">
                          <span className="rounded border border-border bg-background px-2 py-1 font-mono text-[11px] font-medium text-foreground">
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
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline"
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
          <div className="rounded-lg border border-border bg-card p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-2 lg:col-span-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Learning Telemetry</span>
                </div>
                <h3 className="text-xl font-semibold tracking-tight">
                  Track every chapter and lesson locally
                </h3>
                <p className="text-sm text-muted-foreground">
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
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                8 Practical Projects
              </h2>
              <p className="text-sm text-muted-foreground">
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
                <h3 className="text-sm font-medium text-foreground leading-snug">
                  {project.title}
                </h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.stack.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-[10px]">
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
