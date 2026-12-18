import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Layers,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ComposeSceneCanvas,
  type DbHealthState,
} from './ComposeSceneCanvas';
import { useDockerSimStore } from '@/stores/useDockerSimStore';

interface ComposeLine {
  lineNumber: number;
  text: string;
  section: 'network-vol' | 'db' | 'api' | 'web' | 'none';
}

const COMPOSE_YAML_LINES: ComposeLine[] = [
  { lineNumber: 1, text: 'services:', section: 'none' },
  { lineNumber: 2, text: '  web:', section: 'web' },
  { lineNumber: 3, text: '    image: nginx:alpine', section: 'web' },
  { lineNumber: 4, text: '    ports: ["8080:80"]', section: 'web' },
  { lineNumber: 5, text: '    depends_on: [api]', section: 'web' },
  { lineNumber: 6, text: '    networks: [app-net]', section: 'web' },
  { lineNumber: 7, text: '  api:', section: 'api' },
  { lineNumber: 8, text: '    build: ./api', section: 'api' },
  { lineNumber: 9, text: '    depends_on:', section: 'api' },
  { lineNumber: 10, text: '      db: { condition: service_healthy }', section: 'api' },
  { lineNumber: 11, text: '    networks: [app-net]', section: 'api' },
  { lineNumber: 12, text: '  db:', section: 'db' },
  { lineNumber: 13, text: '    image: postgres:16-alpine', section: 'db' },
  { lineNumber: 14, text: '    volumes: ["pgdata:/var/lib/postgresql/data"]', section: 'db' },
  { lineNumber: 15, text: '    healthcheck:', section: 'db' },
  { lineNumber: 16, text: '      test: ["CMD", "pg_isready", "-U", "app"]', section: 'db' },
  { lineNumber: 17, text: '    networks: [app-net]', section: 'db' },
  { lineNumber: 18, text: 'networks:', section: 'network-vol' },
  { lineNumber: 19, text: '  app-net: { driver: bridge }', section: 'network-vol' },
  { lineNumber: 20, text: 'volumes:', section: 'network-vol' },
  { lineNumber: 21, text: '  pgdata:', section: 'network-vol' },
];

const QUICK_COMMANDS = [
  'docker compose up -d',
  'docker compose ps',
  'fail db',
  'docker compose down',
  'docker compose down -v',
];

export function ComposeVisualizer() {
  const [stage, setStage] = useState<0 | 1 | 2 | 3 | 4>(4);
  const [dbHealth, setDbHealth] = useState<DbHealthState>('healthy');
  const [networkExists, setNetworkExists] = useState(true);
  const [volumeExists, setVolumeExists] = useState(true);
  const [activeService, setActiveService] = useState<'network' | 'db' | 'api' | 'web' | 'none'>('web');
  const [isPlaying, setIsPlaying] = useState(false);
  const [commandInput, setCommandInput] = useState('docker compose up -d');
  const [whatHappened, setWhatHappened] = useState(
    'docker compose up created app-net and pgdata, waited for db to pass pg_isready, then started api and web.'
  );
  const [terminalLog, setTerminalLog] = useState<string[]>([
    '$ docker compose up -d',
    'Network app-net Created | Volume pgdata Created | db (healthy) -> api (started) -> web (started on :8080).',
  ]);

  // Step-by-step autoplay when clicking "docker compose up -d"
  useEffect(() => {
    if (!isPlaying) return;
    if (stage >= 4) {
      setIsPlaying(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const next = (stage + 1) as 1 | 2 | 3 | 4;
      applyStage(next);
    }, 900);

    return () => window.clearTimeout(timer);
  }, [isPlaying, stage]);

  const applyStage = (targetStage: 0 | 1 | 2 | 3 | 4) => {
    setStage(targetStage);
    if (targetStage === 0) {
      setDbHealth('stopped');
      setNetworkExists(false);
      setActiveService('none');
      setWhatHappened('Stack stopped. Click Step or Run docker compose up -d to watch startup order.');
    } else if (targetStage === 1) {
      setNetworkExists(true);
      setVolumeExists(true);
      setDbHealth('stopped');
      setActiveService('network');
      setWhatHappened('Step 1/4: Compose created bridge network app-net and ensured named volume pgdata exists.');
    } else if (targetStage === 2) {
      setNetworkExists(true);
      setVolumeExists(true);
      setDbHealth('healthy');
      setActiveService('db');
      setWhatHappened('Step 2/4: db started first with pgdata mounted and passed healthcheck (pg_isready OK).');
    } else if (targetStage === 3) {
      setNetworkExists(true);
      setVolumeExists(true);
      setDbHealth('healthy');
      setActiveService('api');
      setWhatHappened('Step 3/4: Condition db service_healthy satisfied! Compose started api connected to app-net.');
    } else {
      setNetworkExists(true);
      setVolumeExists(true);
      setDbHealth('healthy');
      setActiveService('web');
      setWhatHappened('Step 4/4: web started last, publishing localhost:8080 -> nginx -> http://api:3000 -> db.');
    }
  };

  const executeCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    if (cmd === 'reset' || cmd === 'clear') {
      setIsPlaying(false);
      setVolumeExists(true);
      applyStage(4);
      setTerminalLog(['$ reset', 'Compose stack restored: app-net, pgdata, db (healthy), api, and web running.']);
      return;
    }

    if (cmd.startsWith('docker compose up')) {
      setNetworkExists(true);
      useDockerSimStore.getState().runCommand(cmd);
      setVolumeExists(true);
      setDbHealth('starting');
      setStage(1);
      setActiveService('network');
      setIsPlaying(true);
      const buildNote = cmd.includes('--build') ? ' (rebuilding api image)' : '';
      const msg = `Creating app-net & pgdata${buildNote} -> waiting on db healthcheck -> starting api -> starting web...`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd === 'fail db' || cmd === 'kill db') {
      setIsPlaying(false);
      setNetworkExists(true);
      setStage(2);
      setDbHealth('unhealthy');
      setActiveService('db');
      const msg = 'db healthcheck failed (exit 1)! api & web are blocked because depends_on requires db service_healthy.';
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker compose down') && (cmd.includes(' -v') || cmd.includes('--volumes'))) {
      setIsPlaying(false);
      useDockerSimStore.getState().runCommand(cmd);
      setStage(0);
      setDbHealth('stopped');
      setNetworkExists(false);
      setVolumeExists(false);
      setActiveService('none');
      const msg = 'docker compose down -v stopped web, api, db, removed app-net AND deleted named volume pgdata.';
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker compose down')) {
      setIsPlaying(false);
      useDockerSimStore.getState().runCommand(cmd);
      setStage(0);
      setDbHealth('stopped');
      setNetworkExists(false);
      setActiveService('none');
      const msg = 'docker compose down removed containers and app-net. Named volume pgdata was preserved on disk!';
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker compose logs')) {
      const msg = stage === 0 ? 'No running compose services.' : 'db-1 | ready to accept connections | api-1 | listening :3000';
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker compose ps')) {
      const msg =
        stage === 0
          ? 'NAME   SERVICE   STATUS (0 running)'
          : `db (${dbHealth}), api (${stage >= 3 && dbHealth === 'healthy' ? 'running' : 'waiting'}), web (${stage >= 4 && dbHealth === 'healthy' ? '0.0.0.0:8080->80/tcp' : 'waiting'})`;
      setWhatHappened(`docker compose ps: ${msg}`);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    const msg = `Try: "docker compose up -d", "fail db", "docker compose ps", "docker compose down", or "docker compose down -v".`;
    setWhatHappened(msg);
    setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(commandInput);
  };

  const highlightedSection: ComposeLine['section'] =
    activeService === 'network'
      ? 'network-vol'
      : activeService === 'db'
        ? 'db'
        : activeService === 'api'
          ? 'api'
          : activeService === 'web'
            ? 'web'
            : 'none';

  return (
    <div className="space-y-5">
      {/* Main Top Split: compose.yaml (left) + RoughJS Compose Architecture (right) */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: compose.yaml */}
        <div className="min-w-0 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl bg-[#141210] p-4 font-mono text-xs text-[#e7e5e4]">
            <div className="mb-3 flex items-center justify-between gap-2 text-[#a8a29e]">
              <span className="font-semibold text-[#faf8f5]">compose.yaml</span>
              <span className="text-xs">Stage {stage} / 4</span>
            </div>
            <div className="space-y-0.5 overflow-x-auto" aria-label="compose.yaml definition">
              {COMPOSE_YAML_LINES.map((line) => {
                const isHighlighted =
                  highlightedSection !== 'none' && line.section === highlightedSection;
                return (
                  <div
                    key={line.lineNumber}
                    className={`flex items-start gap-2.5 rounded px-2 py-0.5 transition-colors ${
                      isHighlighted
                        ? 'bg-[#c2410c]/25 text-[#fdba74]'
                        : 'text-[#d6d3d1]'
                    }`}
                  >
                    <span className="w-5 shrink-0 select-none text-right text-[#78716c]">
                      {line.lineNumber}
                    </span>
                    <span className="whitespace-pre">{line.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Controls + RoughJS Compose Diagram + What just happened */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => executeCommand('docker compose up -d')}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                docker compose up -d
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  const next = stage >= 4 ? 1 : ((stage + 1) as 1 | 2 | 3 | 4);
                  applyStage(next);
                }}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/70"
              >
                <ArrowRight className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Step ({stage}/4)
              </button>

              <button
                type="button"
                onClick={() => executeCommand('fail db')}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-warning-subtle px-3.5 py-1.5 text-xs font-semibold text-warning hover:opacity-90"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Simulate db fail
              </button>

              <button
                type="button"
                onClick={() => executeCommand('docker compose down')}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/70"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                down (keep pgdata)
              </button>

              <button
                type="button"
                onClick={() => executeCommand('docker compose down -v')}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-danger-subtle px-3.5 py-1.5 text-xs font-semibold text-danger hover:opacity-90"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                down -v
              </button>
            </div>

            <button
              type="button"
              onClick={() => executeCommand('reset')}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>

          <div className="overflow-hidden">
            <ComposeSceneCanvas
              stage={stage}
              dbHealth={dbHealth}
              networkExists={networkExists}
              volumeExists={volumeExists}
              activeService={activeService}
            />
          </div>

          <div
            role="status"
            aria-live="polite"
            className="rounded-xl bg-surface px-4 py-3 text-sm leading-relaxed text-foreground"
          >
            <span className="mr-2 font-mono text-xs font-bold uppercase tracking-wider text-primary">
              What just happened:
            </span>
            {whatHappened}
          </div>
        </div>
      </div>

      {/* Interactive Mini Terminal */}
      <div className="rounded-2xl bg-surface p-4 sm:p-5">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="min-w-0 space-y-2.5 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Click or type a Compose command
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_COMMANDS.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    setCommandInput(example);
                    executeCommand(example);
                  }}
                  className="min-h-[34px] max-w-full break-all rounded-lg bg-surface-elevated px-2.5 py-1 text-left font-mono text-xs text-foreground transition-colors hover:bg-primary-subtle hover:text-primary cursor-pointer"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-0 space-y-2.5 lg:col-span-7">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <label htmlFor="compose-sim-cmd" className="sr-only">
                Type a Docker Compose command
              </label>
              <input
                id="compose-sim-cmd"
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder="docker compose up -d"
                className="min-h-[42px] min-w-0 flex-1 rounded-xl bg-background px-3.5 font-mono text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <button
                type="submit"
                className="min-h-[42px] shrink-0 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 cursor-pointer"
              >
                Run
              </button>
            </form>

            <div className="rounded-xl bg-[#141210] px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[#e7e5e4]">
              {terminalLog.slice(-4).map((line, i) => (
                <div
                  key={`${i}-${line.slice(0, 12)}`}
                  className={line.startsWith('$') ? 'text-[#fdba74]' : 'text-[#a8a29e]'}
                >
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
