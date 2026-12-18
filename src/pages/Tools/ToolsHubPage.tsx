import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  FileCode2,
  FolderGit2,
  Layers,
  Play,
  Printer,
  RefreshCw,
  SlidersHorizontal,
  Terminal,
  Wrench,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';

interface PlaygroundTool {
  title: string;
  to: string;
  purpose: string;
  icon: typeof Terminal;
  tag: string;
}

const CORE_TOOLS: PlaygroundTool[] = [
  {
    title: 'Dockerfile Builder',
    to: '/tools/dockerfile-builder',
    purpose: 'Generate tuned Dockerfiles, .dockerignore, and compose.yaml with line-by-line notes.',
    icon: FileCode2,
    tag: 'Generator',
  },
  {
    title: 'Simulated Docker Terminal',
    to: '/tools/terminal',
    purpose: 'Run docker commands in a browser simulation as containers, networks, and volumes appear.',
    icon: Terminal,
    tag: 'Simulated CLI',
  },
  {
    title: 'Layer Cache Simulator',
    to: '/tools/cache-simulator',
    purpose: 'Reorder Dockerfile steps to see exactly which cached layers survive a code change.',
    icon: RefreshCw,
    tag: 'Cache lab',
  },
  {
    title: 'Visual Command & Compose Builders',
    to: '/tools/builders',
    purpose: 'Pick docker run flags visually or arrange services into clean compose.yaml files.',
    icon: SlidersHorizontal,
    tag: 'Visual builder',
  },
];

const PRACTICE_AND_REFERENCE: PlaygroundTool[] = [
  {
    title: 'Fix-It Challenges',
    to: '/challenges',
    purpose: 'Diagnose broken Dockerfiles, bad ports, and crash-looping containers under pressure.',
    icon: Wrench,
    tag: 'Debugging',
  },
  {
    title: 'Practical Projects',
    to: '/projects',
    purpose: 'Step through real-world container workflows from Nginx basics to cloud deployments.',
    icon: FolderGit2,
    tag: '8 projects',
  },
  {
    title: 'Docker Field Guides',
    to: '/guides',
    purpose: 'Operational playbooks for runtimes, exit codes, Buildx multi-arch, BuildKit secrets, and signing.',
    icon: BookOpen,
    tag: '6 playbooks',
  },
  {
    title: 'Docker Glossary',
    to: '/glossary',
    purpose: 'Clear, beginner-friendly definitions for image layers, namespaces, cgroups, and mounts.',
    icon: BookOpen,
    tag: 'Reference',
  },
  {
    title: 'Printable Cheat Sheet',
    to: '/cheatsheet',
    purpose: 'Compact single-page command reference ready to bookmark or print.',
    icon: Printer,
    tag: 'Quick lookup',
  },
];

export function ToolsHubPage() {
  useDocumentTitle(
    'Docker Playground | DockerLearn',
    'Interactive Docker learning tools: Build & Run Visualizer, Dockerfile Builder, Simulated Terminal, Layer Cache Simulator, and Visual Builders.',
    {
      canonicalPath: '/tools',
      jsonLd: buildPageResourceJsonLd({
        name: 'DockerLearn Playground',
        description:
          'Browser-based interactive tools for practicing Dockerfiles, container filesystems, build caching, and Compose.',
        path: '/tools',
      }),
    },
  );

  return (
    <PageContainer className="py-12 sm:py-16 lg:py-20">
      <div className="space-y-16 sm:space-y-20">
        {/* Intro */}
        <header className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            DockerLearn Playground
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Experiment safely, inspect every layer
          </h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Interactive tools built to turn abstract container mechanics into visible steps you can
            poke at, break, and reset right inside your browser.
          </p>
        </header>

        {/* Flagship Visualizer Hero */}
        <section
          aria-labelledby="flagship-visualizer-heading"
          className="rounded-3xl bg-surface p-6 sm:p-10"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Flagship Interactive Tool
              </div>
              <h2
                id="flagship-visualizer-heading"
                className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
              >
                Build &amp; Run Visualizer
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                Watch what actually happens when you run docker build (build context, BuildKit steps,
                cache hits, stacked read-only layers) and when you run docker run (writable upperdir,
                Copy-on-Write edits, whiteout deletes, and volumes).
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/tools/visualizer?mode=build"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  Watch docker build
                </Link>
                <Link
                  to="/tools/visualizer?mode=run"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted/70"
                >
                  <Play className="h-4 w-4 text-primary" aria-hidden="true" />
                  Watch docker run
                </Link>
              </div>
            </div>

            <div className="rounded-2xl bg-background/90 p-5 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Included inside the visualizer
              </p>
              <ul className="mt-3 space-y-2.5 text-sm text-foreground">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  <span>Node.js, Python, and Go Dockerfile builds with code-only cache simulation</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  <span>Step-by-step BuildKit layer SHA, disk size, and added file trees</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  <span>Live OverlayFS shell testing touch, echo copy-up, rm whiteouts, and pgdata volume writes</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Core Interactive Tools */}
        <section aria-labelledby="builders-sandboxes-heading" className="space-y-6">
          <div className="space-y-1">
            <h2
              id="builders-sandboxes-heading"
              className="font-display text-2xl font-bold tracking-tight text-foreground"
            >
              Interactive Builders &amp; Sandboxes
            </h2>
            <p className="text-sm text-muted-foreground">
              Safe browser environments for writing Dockerfiles, testing flags, and tracing layer caches.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {CORE_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.to}
                  to={tool.to}
                  className="group flex flex-col justify-between gap-4 rounded-2xl bg-surface/75 p-6 transition-colors hover:bg-surface"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {tool.tag}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">{tool.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{tool.purpose}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Guided Practice & Reference */}
        <section aria-labelledby="practice-reference-heading" className="space-y-6">
          <div className="space-y-1">
            <h2
              id="practice-reference-heading"
              className="font-display text-2xl font-bold tracking-tight text-foreground"
            >
              Guided Practice &amp; Reference
            </h2>
            <p className="text-sm text-muted-foreground">
              Apply what you learned on realistic troubleshooting drills and lookup guides.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {PRACTICE_AND_REFERENCE.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex flex-col justify-between gap-4 rounded-2xl bg-surface/55 p-6 transition-colors hover:bg-surface"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground group-hover:text-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {item.tag}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{item.purpose}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
