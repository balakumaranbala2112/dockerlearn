import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Terminal } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { SimulatedDockerTerminal } from '@/components/tools/SimulatedDockerTerminal';
import { createInitialSimState, type SimState } from '@/lib/dockerSim/engine';
import { useDockerSimStore } from '@/stores/useDockerSimStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const VERIFIED_PLAYGROUNDS = [
  {
    name: 'Killercoda: Docker Playground',
    url: 'https://killercoda.com/docker',
    description:
      'Interactive browser-based scenarios running real Linux containers, Dockerfiles, networks, and Compose labs without local setup.',
  },
  {
    name: 'iximiuz Labs: Docker MicroVM Playground',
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

function buildInitialStateForCommand(cmd?: string): SimState {
  const base = createInitialSimState();
  if (!cmd) return base;

  const conflictContainerName = /(?:--name(?:\s+|=))([^\s"']+)/.exec(cmd)?.[1];
  const conflictNetworkCreate = /network\s+create\b.*?([^\s-][^\s]*)\s*$/.exec(cmd)?.[1];
  const conflictVolumeCreate = /volume\s+create\b.*?([^\s-][^\s]*)\s*$/.exec(cmd)?.[1];

  const extraNetworks = [
    { name: 'app-net', driver: 'bridge' as const, subnet: '172.19.0.0/16', internal: false },
  ].filter((n) => n.name !== conflictNetworkCreate);

  const preVolumes = [
    { name: 'pgdata', driver: 'local' as const, mountpoint: '/var/lib/docker/volumes/pgdata/_data' },
  ].filter((v) => v.name !== conflictVolumeCreate);

  const preContainers: SimState['containers'] = [
    {
      id: '4e9b2f81d1c0a3a89d60f4b7e5f2b311',
      name: 'web',
      image: 'nginx:alpine',
      status: 'Up 1 minute',
      ports: ['0.0.0.0:8080->80/tcp'],
      network: 'bridge',
      volumes: [],
      env: {},
      cmd: 'nginx -g "daemon off;"',
      logs: ['172.17.0.1 - "GET / HTTP/1.1" 200 615', '172.17.0.1 - "GET /health HTTP/1.1" 200 2'],
    },
    {
      id: '8d1a00249c1b91e20a7b8c1d4e9b2f81',
      name: 'api',
      image: 'node:20-alpine',
      status: 'Up 1 minute',
      ports: ['0.0.0.0:3000->3000/tcp'],
      network: 'app-net',
      volumes: [],
      env: { NODE_ENV: 'production', PORT: '3000' },
      cmd: 'node dist/server.js',
      logs: ['[api] Listening on :3000 inside app-net', '[api] Connected cleanly to db:5432'],
    },
    {
      id: '91c8f10ab402123456789abcdef01234',
      name: 'db',
      image: 'postgres:16-alpine',
      status: 'Up 1 minute',
      ports: [],
      network: 'app-net',
      volumes: ['pgdata:/var/lib/postgresql/data'],
      env: { POSTGRES_USER: 'postgres' },
      cmd: 'postgres',
      logs: ['database system is ready to accept connections'],
    },
    {
      id: 'a7c4e91f02b834567890fedcba123456',
      name: 'redis',
      image: 'redis:7-alpine',
      status: 'Up 1 minute',
      ports: ['6379/tcp'],
      network: 'bridge',
      volumes: [],
      env: {},
      cmd: 'redis-server',
      logs: ['Ready to accept connections tcp'],
    },
  ];

  return {
    ...base,
    networks: [...base.networks, ...extraNetworks],
    volumes: preVolumes,
    containers: preContainers.filter((c) => c.name !== conflictContainerName),
  };
}

export function TerminalPage() {
  useDocumentTitle('Simulated Docker Terminal - DockerLearn');
  const [searchParams] = useSearchParams();
  const cmdParam = searchParams.get('cmd')?.trim() || undefined;
  const { simState, events, setSimState, resetSim } = useDockerSimStore();
  const [seededForParam, setSeededForParam] = useState<string | undefined>(undefined);

  const seededState = useMemo(() => buildInitialStateForCommand(cmdParam), [cmdParam]);

  useEffect(() => {
    if (cmdParam && seededForParam !== cmdParam) {
      resetSim(seededState);
      setSeededForParam(cmdParam);
    }
  }, [cmdParam, seededForParam, seededState, resetSim]);

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/tools"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Playground
          </Link>

          <Link
            to="/commands"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            Browse 138 CLI Commands
          </Link>
        </div>

        <header className="max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
              Simulated Environment
            </span>
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted-foreground">
              Live Topology View
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Simulated Docker CLI &amp; Topology Sandbox
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            Practice <code className="font-mono">run</code>, <code className="font-mono">ps</code>,{' '}
            <code className="font-mono">images</code>, <code className="font-mono">pull</code>,{' '}
            <code className="font-mono">build</code>, <code className="font-mono">network</code>, and{' '}
            <code className="font-mono">volume</code> commands safely in-browser while watching
            containers and bridges update live.
          </p>
        </header>

        <SimulatedDockerTerminal
          state={simState}
          onStateChange={(next) => setSimState(next, next.commandHistory.at(-1) ?? 'terminal')}
          initialCommand={cmdParam && seededForParam === cmdParam ? cmdParam : undefined}
        />

        {events.length > 0 && (
          <section className="space-y-3 rounded-2xl bg-surface/65 p-5" aria-label="Engine events log">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent Shared Engine Events ({events.length})
            </h2>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[...events].reverse().slice(0, 4).map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-background/80 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-foreground">{ev.summary}</span>
                  <span className="shrink-0 font-mono text-xs text-primary">{ev.type}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="space-y-5 rounded-3xl bg-surface/65 p-6 sm:p-8">
          <div className="space-y-1.5">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground">
              <Terminal className="h-5 w-5 text-primary" aria-hidden="true" />
              Real Cloud Docker Playgrounds (Verified Links)
            </h2>
            <p className="text-sm text-muted-foreground">
              Need a real Linux kernel to compile native binaries or test real kernel cgroups?
              Launch a disposable cloud sandbox at any of these verified playgrounds:
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {VERIFIED_PLAYGROUNDS.map((pg) => (
              <a
                key={pg.url}
                href={pg.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between gap-2 rounded-2xl bg-background p-5 transition-colors hover:bg-background/80"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                    {pg.name}
                  </span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {pg.description}
                </p>
              </a>
            ))}
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
