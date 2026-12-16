import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Bug,
  FileCode2,
  FolderGit2,
  Layers,
  Printer,
  Terminal,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const TOOL_CARDS = [
  {
    title: 'Dockerfile Builder',
    to: '/tools/dockerfile-builder',
    badge: '7 Stacks',
    icon: FileCode2,
    description:
      'Generate production Dockerfiles, .dockerignore, and compose.yaml for Python, Node.js, Go, Rust, Java, PHP, and ASP.NET Core with Bad vs Good comparison.',
  },
  {
    title: 'Simulated Docker Terminal',
    to: '/tools/terminal',
    badge: 'In-Browser CLI',
    icon: Terminal,
    description:
      'Practice docker run, ps, images, pull, build, network, and volume commands beside a live visual container topology.',
  },
  {
    title: 'Layer Cache Simulator',
    to: '/tools/cache-simulator',
    badge: 'Cache Visualizer',
    icon: Layers,
    description:
      'Reorder Dockerfile instructions and test source vs lockfile edits to see cache hits and cascade rebuilds instantly.',
  },
  {
    title: 'Visual Command & Compose Builders',
    to: '/tools/builders',
    badge: 'No-Guessing YAML',
    icon: Boxes,
    description:
      'Compose multi-flag docker run commands interactively and build segmented Compose stacks with plain-English explanations.',
  },
  {
    title: 'Break-It / Fix-It Challenges',
    to: '/challenges',
    badge: '+60 XP Each',
    icon: Bug,
    description:
      'Diagnose realistic broken Dockerfiles, networking traps, Exit 137 hangs, and secret leaks from container logs.',
  },
  {
    title: 'Guided Practical Labs',
    to: '/projects',
    badge: '8 Auto-Checked Labs',
    icon: FolderGit2,
    description:
      'Step-by-step projects from Nginx and MERN stacks to AWS EC2 with simulated CLI checks and hints.',
  },
  {
    title: 'Docker Glossary',
    to: '/glossary',
    badge: 'Reference',
    icon: BookOpen,
    description:
      'Searchable plain-English definitions for containers, OverlayFS, namespaces, cgroups, Bridge DNS, SBOMs, and more.',
  },
  {
    title: 'Printable Cheat Sheet',
    to: '/cheatsheet',
    badge: 'Print / PDF',
    icon: Printer,
    description:
      'Clean quick-reference wall sheet of essential CLI commands, Dockerfile instructions, and Compose patterns.',
  },
];

export function ToolsHubPage() {
  useDocumentTitle('Interactive Docker Tools | DockerLearn');

  return (
    <PageContainer>
      <div className="mb-8 space-y-2 border-b border-border pb-6">
        <Badge variant="brand" className="font-mono">
          Hands-On Workbench
        </Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Interactive Docker Tools &amp; Playgrounds
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Practice writing Dockerfiles, debugging broken Compose setups, testing cache layers, and
          running container commands directly inside your browser.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOOL_CARDS.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link key={tool.to} to={tool.to} className="group block">
              <Card className="h-full transition-colors group-hover:border-brand/50">
                <CardHeader className="pb-2">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-brand">
                      <Icon className="h-4 w-4" />
                    </div>
                    <Badge variant="outline" className="font-mono text-xs">
                      {tool.badge}
                    </Badge>
                  </div>
                  <CardTitle className="flex items-center justify-between text-base">
                    <span>{tool.title}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-relaxed text-prose">
                    {tool.description}
                  </CardDescription>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </PageContainer>
  );
}
