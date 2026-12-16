import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Terminal } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SimulatedDockerTerminal } from '@/components/tools/SimulatedDockerTerminal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const VERIFIED_PLAYGROUNDS = [
  {
    name: 'Killercoda — Docker Playground',
    url: 'https://killercoda.com/docker',
    description:
      'Interactive browser-based scenarios running real Linux containers, Dockerfiles, networks, and Compose labs without local setup.',
  },
  {
    name: 'iximiuz Labs — Docker MicroVM Playground',
    url: 'https://labs.iximiuz.com/playgrounds/docker',
    description:
      'Full remote Linux microVM in your browser with root access, real Docker Engine, port forwarding, and remote SSH contexts.',
  },
  {
    name: 'Play with Docker (PWD)',
    url: 'https://labs.play-with-docker.com/',
    description:
      'Classic multi-node browser sandbox for quick Docker CLI tests and multi-host Swarm cluster practice.',
  },
  {
    name: 'Docker Official Learning Center',
    url: 'https://docs.docker.com/learn/',
    description:
      'Official Docker hands-on guides, workshops, and desktop container tutorials.',
  },
];

export function TerminalPage() {
  useDocumentTitle('Simulated Docker Terminal | DockerLearn');

  return (
    <PageContainer>
      <div className="mb-6 space-y-2 border-b border-border pb-6">
        <Link
          to="/tools"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Interactive Tools
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand" className="font-mono">
            Simulated Environment
          </Badge>
          <Badge variant="outline" className="font-mono">
            Live Topology View
          </Badge>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Simulated Docker CLI &amp; Topology Sandbox
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Practice <code className="font-mono">run</code>, <code className="font-mono">ps</code>,{' '}
          <code className="font-mono">images</code>, <code className="font-mono">pull</code>,{' '}
          <code className="font-mono">build</code>, <code className="font-mono">network</code>, and{' '}
          <code className="font-mono">volume</code> commands safely in-browser while watching
          containers and bridges update live.
        </p>
      </div>

      <SimulatedDockerTerminal />

      <section className="mt-10 space-y-4 border-t border-border pt-8">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Terminal className="h-4 w-4 text-brand" />
            Real Cloud Docker Playgrounds (Verified Links)
          </h2>
          <p className="text-sm text-muted-foreground">
            Need a real Linux kernel to compile native binaries or test real kernel cgroups? Launch
            a real disposable sandbox at any of these verified playgrounds:
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {VERIFIED_PLAYGROUNDS.map((pg) => (
            <a
              key={pg.url}
              href={pg.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block"
            >
              <Card className="h-full transition-colors group-hover:border-brand/50">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between gap-2 text-sm font-bold text-foreground">
                    <span>{pg.name}</span>
                    <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-brand" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-xs leading-relaxed text-prose">
                    {pg.description}
                  </CardDescription>
                </CardContent>
              </Card>
            </a>
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
