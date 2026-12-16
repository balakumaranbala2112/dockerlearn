import { useState, useRef, useEffect } from 'react';
import {
  AlertCircle,
  Box,
  HardDrive,
  Layers,
  Network,
  Play,
  RotateCcw,
  Terminal as TerminalIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createInitialSimState,
  executeSimulatedDockerCommand,
  type SimState,
} from '@/lib/dockerSim/engine';
import { cn } from '@/lib/utils';

interface TerminalLine {
  kind: 'cmd' | 'out' | 'err';
  text: string;
}

interface SimulatedDockerTerminalProps {
  state?: SimState;
  initialState?: SimState;
  initialCommand?: string;
  onStateChange?: (next: SimState) => void;
  quickCommands?: string[];
  showTopology?: boolean;
  initialBanner?: string;
}

export function SimulatedDockerTerminal({
  state: controlledState,
  initialState,
  initialCommand,
  onStateChange,
  quickCommands = [
    'docker ps',
    'docker network create app-net',
    'docker run -d --name api --network app-net -p 3000:3000 node:20-alpine',
    'docker run -d --name db --network app-net -v pg_data:/var/lib/postgresql/data postgres:16-alpine',
    'docker logs api',
  ],
  showTopology = true,
  initialBanner = 'Simulated Docker Engine ready. Type "help" or click a quick command below.',
}: SimulatedDockerTerminalProps) {
  const [internalState, setInternalState] = useState<SimState>(() => initialState ?? createInitialSimState());
  const simState = controlledState ?? internalState;
  const setSimState = onStateChange ?? setInternalState;

  const [lines, setLines] = useState<TerminalLine[]>([{ kind: 'out', text: initialBanner }]);
  const [input, setInput] = useState('');
  const [historyIdx, setHistoryIdx] = useState(-1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastAutoCmdRef = useRef<string | null>(null);

  useEffect(() => {
    if (initialCommand && lastAutoCmdRef.current !== initialCommand) {
      lastAutoCmdRef.current = initialCommand;
      runCommand(initialCommand);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCommand]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const result = executeSimulatedDockerCommand(simState, trimmed);
    setSimState(result.nextState);
    setHistoryIdx(-1);

    if (result.clearTerminal) {
      setLines([{ kind: 'out', text: 'Terminal cleared.' }]);
      return;
    }

    setLines((prev) => [
      ...prev,
      { kind: 'cmd', text: `$ ${trimmed}` },
      ...(result.output
        ? [{ kind: result.isError ? ('err' as const) : ('out' as const), text: result.output }]
        : []),
    ]);
  };

  const handleReset = () => {
    const fresh = createInitialSimState();
    setSimState(fresh);
    setLines([{ kind: 'out', text: 'Engine state reset to clean defaults.' }]);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const hist = simState.commandHistory;
    if (hist.length === 0) return;

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIdx = historyIdx === -1 ? hist.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(nextIdx);
      setInput(hist[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx === -1) return;
      if (historyIdx >= hist.length - 1) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const nextIdx = historyIdx + 1;
        setHistoryIdx(nextIdx);
        setInput(hist[nextIdx]);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning-subtle/30 px-3.5 py-2 text-xs text-prose">
        <span className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-warning" />
          <span>
            <strong className="text-foreground">Simulated Environment:</strong> Runs in-memory inside
            your browser without pulling gigabytes or touching your OS.
          </span>
        </span>
        <Button type="button" size="sm" variant="ghost" onClick={handleReset} className="h-7 px-2 text-xs">
          <RotateCcw className="h-3 w-3" />
          Reset Engine
        </Button>
      </div>

      <div className={cn('grid grid-cols-1 gap-4', showTopology && 'lg:grid-cols-12')}>
        {/* Interactive CLI Terminal */}
        <Card className={cn(showTopology ? 'lg:col-span-7' : '', 'overflow-hidden')}>
          <CardHeader className="flex flex-row items-center justify-between bg-surface/70 py-2.5">
            <CardTitle className="flex items-center gap-2 font-mono text-xs font-bold">
              <TerminalIcon className="h-3.5 w-3.5 text-brand" />
              <span>docker-sim@local:~/workspace</span>
            </CardTitle>
            <Badge variant="outline" className="font-mono text-xs">
              Simulated
            </Badge>
          </CardHeader>

          <CardContent className="p-0">
            <div
              ref={scrollRef}
              className="h-72 overflow-y-auto bg-code-bg p-4 font-mono text-xs leading-relaxed space-y-2"
            >
              {lines.map((line, i) => (
                <pre
                  key={i}
                  className={cn(
                    'whitespace-pre-wrap [overflow-wrap:anywhere]',
                    line.kind === 'cmd' && 'font-semibold text-brand',
                    line.kind === 'err' && 'text-danger',
                    line.kind === 'out' && 'text-foreground/90'
                  )}
                >
                  {line.text}
                </pre>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runCommand(input);
                setInput('');
              }}
              className="flex items-center gap-2 bg-surface/65 px-3 py-2"
            >
              <span className="font-mono text-xs font-bold text-brand">$</span>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a docker command (e.g. docker run -d -p 8080:80 nginx:alpine)"
                aria-label="Simulated Docker command input"
                className="flex-1 bg-transparent font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <Button type="submit" size="sm" variant="brand" className="h-7 px-3 text-xs">
                <Play className="h-3 w-3" />
                Run
              </Button>
            </form>

            {quickCommands.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 bg-surface/40 p-2.5">
                <span className="text-xs font-medium text-muted-foreground mr-1">Try:</span>
                {quickCommands.map((qc) => (
                  <button
                    key={qc}
                    type="button"
                    onClick={() => runCommand(qc)}
                    className="rounded border border-border bg-background px-2 py-1 font-mono text-xs text-foreground hover:border-brand/50 hover:bg-accent transition-colors cursor-pointer text-left [overflow-wrap:anywhere]"
                  >
                    {qc}
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Live Engine Topology Visualizer */}
        {showTopology && (
          <Card className="lg:col-span-5">
            <CardHeader className=" bg-surface/70 py-2.5">
              <CardTitle className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span>Live Engine Topology</span>
                <span className="font-mono text-muted-foreground font-normal">
                  {simState.containers.filter((c) => c.status.startsWith('Up')).length} running
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-4 text-xs">
              {/* Containers */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-muted-foreground">
                  <Box className="h-3.5 w-3.5 text-brand" />
                  <span>Containers ({simState.containers.length})</span>
                </div>
                {simState.containers.length === 0 ? (
                  <p className="rounded border border-dashed border-border px-3 py-2 text-muted-foreground">
                    No containers created yet. Run a container to watch it appear here.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {simState.containers.map((c) => {
                      const up = c.status.startsWith('Up');
                      return (
                        <div
                          key={c.id}
                          className={cn(
                            'rounded-lg border p-2.5 space-y-1',
                            up ? 'border-success/40 bg-success-subtle/20' : 'border-border bg-surface/40 opacity-75'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-foreground">{c.name}</span>
                            <Badge variant="outline" className={cn('font-mono text-xs', up ? 'text-success border-success/40' : 'text-muted-foreground')}>
                              {up ? 'Running' : 'Exited'}
                            </Badge>
                          </div>
                          <div className="font-mono text-muted-foreground">
                            {c.image} · net: {c.network}
                          </div>
                          {(c.ports.length > 0 || c.volumes.length > 0) && (
                            <div className="flex flex-wrap gap-1 pt-0.5 font-mono">
                              {c.ports.map((p) => (
                                <span key={p} className="rounded bg-background px-1.5 py-0.5 border border-border">
                                  {p}
                                </span>
                              ))}
                              {c.volumes.map((v) => (
                                <span key={v} className="rounded bg-background px-1.5 py-0.5 border border-border">
                                  vol: {v.split(':')[0]}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Networks */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-muted-foreground">
                  <Network className="h-3.5 w-3.5 text-brand" />
                  <span>Networks ({simState.networks.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {simState.networks.map((n) => (
                    <span
                      key={n.name}
                      className="rounded-md border border-border bg-surface px-2 py-1 font-mono text-foreground"
                    >
                      {n.name} ({n.driver})
                    </span>
                  ))}
                </div>
              </div>

              {/* Volumes */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-muted-foreground">
                  <HardDrive className="h-3.5 w-3.5 text-brand" />
                  <span>Named Volumes ({simState.volumes.length})</span>
                </div>
                {simState.volumes.length === 0 ? (
                  <p className="text-muted-foreground">None created yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {simState.volumes.map((v) => (
                      <span
                        key={v.name}
                        className="rounded-md border border-border bg-surface px-2 py-1 font-mono text-foreground"
                      >
                        {v.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Images */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-muted-foreground">
                  <Layers className="h-3.5 w-3.5 text-brand" />
                  <span>Local Images ({simState.images.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {simState.images.map((i) => (
                    <span
                      key={`${i.repository}:${i.tag}`}
                      className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-muted-foreground"
                    >
                      {i.repository}:{i.tag}
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
