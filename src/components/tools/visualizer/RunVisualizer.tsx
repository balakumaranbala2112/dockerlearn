import React, { useMemo, useState } from 'react';
import {
  FileCode2,
  FileMinus,
  FolderOpen,
  Globe,
  HardDrive,
  RotateCcw,
  Shield,
  Terminal,
} from 'lucide-react';
import { INITIAL_RUN_FS, type FsNodeItem } from './presets';
import { RunSceneCanvas, type ActiveRunContainer } from './RunSceneCanvas';
import { useDockerSimStore } from '@/stores/useDockerSimStore';

function cloneFs(): FsNodeItem[] {
  return INITIAL_RUN_FS.map((item) => ({ ...item }));
}

function getBaseName(filePath: string): string {
  const parts = filePath.split('/');
  return parts[parts.length - 1] || filePath;
}

function getDirName(filePath: string): string {
  const idx = filePath.lastIndexOf('/');
  return idx > 0 ? filePath.slice(0, idx) : '/';
}

const DEFAULT_CONTAINER: ActiveRunContainer = {
  name: 'web',
  image: 'nginx:alpine',
  pid1: 'nginx -g "daemon off;"',
  hostPort: 8080,
  containerPort: 80,
  memoryLimit: '512m',
  cpuLimit: '1.0',
};

const QUICK_COMMANDS = [
  'docker run -d --name web -p 8080:80 --memory=512m --cpus=1 nginx:alpine',
  'docker run -d --name api -p 3000:3000 --memory=256m --cpus=0.5 node-api:1.0',
  'docker run -d --name private nginx:alpine',
  'curl localhost:8080',
  'touch /app/session.lock',
  'echo "v2" > /app/config.json',
  'rm /app/README.md',
  'docker rm -f web',
];

function inferPid1(image: string): string {
  const lower = image.toLowerCase();
  if (lower.includes('nginx')) return 'nginx -g "daemon off;"';
  if (lower.includes('python') || lower.includes('py')) return 'uvicorn app.main:app';
  if (lower.includes('go')) return '/server';
  if (lower.includes('redis')) return 'redis-server';
  if (lower.includes('postgres')) return 'postgres -D /var/lib/postgresql/data';
  return 'node dist/server.js';
}

const VALUE_FLAGS = new Set([
  '--name', '-p', '--publish', '--memory', '-m', '--cpus', '--network',
  '--net', '--user', '-u', '-e', '--env', '-v', '--volume', '--restart',
]);

function parseDockerRun(cmd: string): ActiveRunContainer {
  const tokens = cmd.match(/"[^"]+"|'[^']+'|\S+/g) ?? [];
  let name = 'app-1';
  let hostPort: number | null = null;
  let containerPort = 80;
  let memoryLimit = 'unlimited';
  let cpuLimit = 'host';
  let image = 'nginx:alpine';

  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t === '--name' && tokens[i + 1]) {
      name = tokens[++i];
    } else if (t.startsWith('--name=')) {
      name = t.slice(7);
    } else if ((t === '-p' || t === '--publish') && tokens[i + 1]) {
      const mapping = tokens[++i];
      const parts = mapping.split(':');
      if (parts.length >= 2) {
        hostPort = Number(parts[0]) || 8080;
        containerPort = Number(parts[1]) || 80;
      } else {
        hostPort = Number(parts[0]) || 80;
        containerPort = hostPort;
      }
    } else if ((t === '--memory' || t === '-m') && tokens[i + 1]) {
      memoryLimit = tokens[++i];
    } else if (t.startsWith('--memory=')) {
      memoryLimit = t.slice(9);
    } else if (t === '--cpus' && tokens[i + 1]) {
      cpuLimit = tokens[++i];
    } else if (t.startsWith('--cpus=')) {
      cpuLimit = t.slice(7);
    } else if (VALUE_FLAGS.has(t) && tokens[i + 1]) {
      i += 1;
    } else if (t.startsWith('-')) {
      // flag
    } else if (i >= 2) {
      image = t;
    }
  }

  return {
    name,
    image,
    pid1: inferPid1(image),
    hostPort,
    containerPort,
    memoryLimit,
    cpuLimit,
    stopped: false,
  };
}

export function RunVisualizer() {
  const [container, setContainer] = useState<ActiveRunContainer | null>(() => ({ ...DEFAULT_CONTAINER }));
  const [fsItems, setFsItems] = useState<FsNodeItem[]>(() => cloneFs());
  const [commandInput, setCommandInput] = useState('curl localhost:8080');
  const [packetPulse, setPacketPulse] = useState(0);
  const [trafficActive, setTrafficActive] = useState(true);
  const [whatHappened, setWhatHappened] = useState<string>(
    'docker run started container "web" with PID 1, read-only layers, empty writable lid, 512m RAM cap, and -p 8080:80 NAT.'
  );
  const [terminalLog, setTerminalLog] = useState<string[]>([
    '$ docker run -d --name web -p 8080:80 --memory=512m --cpus=1 nginx:alpine',
    'Container web running (PID 1). Port :8080 forwarded via iptables DNAT to container :80.',
  ]);
  const [activeLayerTarget, setActiveLayerTarget] = useState<'upper' | 'lower' | 'volume' | 'all'>('all');

  const stats = useMemo(() => {
    const added = fsItems.filter((f) => f.layer === 'upper' && !f.deleted && !f.copiedUp).length;
    const copiedUp = fsItems.filter((f) => f.layer === 'upper' && f.copiedUp).length;
    const whiteouts = fsItems.filter((f) => f.deleted).length;
    const volumeFiles = fsItems.filter((f) => f.layer === 'volume' && !f.deleted).length;
    return { added, copiedUp, whiteouts, volumeFiles };
  }, [fsItems]);

  const executeCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    if (cmd === 'reset' || cmd === 'clear') {
      setContainer({ ...DEFAULT_CONTAINER });
      setFsItems(cloneFs());
      setTrafficActive(true);
      setPacketPulse((n) => n + 1);
      const msg = 'Reset Docker host to initial running container "web" (-p 8080:80, 512m RAM, 1.0 CPU).';
      setWhatHappened(msg);
      setTerminalLog(['$ reset', msg]);
      setActiveLayerTarget('all');
      return;
    }

    if (cmd.startsWith('docker run')) {
      const next = parseDockerRun(cmd);
      setContainer(next);
      useDockerSimStore.getState().runCommand(cmd);
      setFsItems(cloneFs());
      setTrafficActive(next.hostPort !== null);
      setPacketPulse((n) => n + 1);
      const portNote = next.hostPort
        ? `and published host port :${next.hostPort} -> container :${next.containerPort} via NAT.`
        : 'with NO -p host port mapping (not reachable from browser).';
      const msg = `Created container "${next.name}" (${next.image}, PID 1, ${next.memoryLimit} RAM) ${portNote}`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker stop')) {
      if (!container) {
        const msg = 'No container exists to stop.';
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }
      setContainer({ ...container, stopped: true });
      useDockerSimStore.getState().runCommand(cmd);
      setTrafficActive(false);
      const msg = `Stopped "${container.name}" (Exited (0)): PID 1 and port listener shut down, while its thin writable lid (upperdir) stays on disk until docker rm!`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker start')) {
      if (!container) {
        const msg = 'No container exists to start. Run docker run first.';
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }
      setContainer({ ...container, stopped: false });
      useDockerSimStore.getState().runCommand(cmd);
      setTrafficActive(container.hostPort !== null);
      const msg = `Started "${container.name}" again: upperdir edits remained intact across stop/start.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker rm')) {
      const removedName = container?.name ?? 'container';
      setContainer(null);
      useDockerSimStore.getState().runCommand(cmd);
      setFsItems(cloneFs());
      setTrafficActive(false);
      const msg = `Removed "${removedName}" via docker rm: its thin writable lid vanished permanently while read-only image layers stay cached.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('curl')) {
      if (!container || container.stopped) {
        const msg = 'Connection refused: no running container is listening on the Docker host.';
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }
      const reqPort = Number(cmd.match(/:(\d+)/)?.[1] ?? 8080);
      if (container.hostPort === reqPort) {
        setTrafficActive(true);
        setPacketPulse((n) => n + 1);
        const msg = `HTTP packet traveled Browser -> Host :${reqPort} -> iptables DNAT -> Container "${container.name}" :${container.containerPort} (200 OK).`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      } else {
        setTrafficActive(false);
        const msg = `curl: (7) Failed to connect to localhost:${reqPort} (container only listens on ${container.hostPort ? `:${container.hostPort}` : 'private IP without -p'}).`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      }
      return;
    }

    if (cmd === 'ls' || cmd.startsWith('ls ') || cmd.startsWith('cat ') || /^touch\s+/.test(cmd) || /^echo\s+/.test(cmd) || /^rm(?:\s+-\w+)?\s+/.test(cmd)) {
      if (!container || container.stopped) {
        const msg = `Error: cannot run shell command because the container is ${container?.stopped ? 'stopped (Exited)' : 'removed'}. Run "docker start" or "docker run" first.`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }
    }

    if (cmd === 'ls' || cmd.startsWith('ls ')) {
      const target = cmd.split(/\s+/)[1] || '/';
      const visible = fsItems
        .filter((f) => !f.deleted && !f.path.includes('/.wh.') && (target === '/' || f.path.startsWith(target)))
        .map((f) => `${f.path} (${f.layer})`);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, visible.join('  |  ') || '(empty)']);
      return;
    }

    if (cmd.startsWith('cat ')) {
      const target = cmd.slice(4).trim();
      const whiteoutPath = `${getDirName(target)}/.wh.${getBaseName(target)}`;
      const isHidden = fsItems.some((f) => f.path === whiteoutPath && f.deleted);
      if (isHidden) {
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, `cat: ${target}: No such file (hidden by ${whiteoutPath})`]);
        return;
      }
      const upperOrVol = fsItems.find((f) => f.path === target && (f.layer === 'upper' || f.layer === 'volume'));
      const found = upperOrVol || fsItems.find((f) => f.path === target && f.layer === 'lower');
      setTerminalLog((prev) => [
        ...prev.slice(-5),
        `$ ${cmd}`,
        found ? found.content : `cat: ${target}: No such file or directory`,
      ]);
      return;
    }

    const touchMatch = cmd.match(/^touch\s+(\S+)$/);
    if (touchMatch) {
      let targetPath = touchMatch[1];
      if (!targetPath.startsWith('/')) targetPath = `/app/${targetPath}`;
      const isVolume = targetPath.startsWith('/var/lib/app/data/');
      const whiteoutPath = `${getDirName(targetPath)}/.wh.${getBaseName(targetPath)}`;

      setFsItems((prev) => {
        const cleaned = prev.filter((f) => f.path !== whiteoutPath);
        const existingLower = cleaned.find((f) => f.path === targetPath && f.layer === 'lower');
        const existingTarget = cleaned.find((f) => f.path === targetPath && f.layer !== 'lower');
        if (existingTarget) return cleaned;
        return [
          ...cleaned,
          {
            path: targetPath,
            layer: isVolume ? 'volume' : 'upper',
            content: existingLower ? existingLower.content : '(empty file created with touch)',
            copiedUp: Boolean(existingLower && !isVolume),
          },
        ];
      });

      const msg = isVolume
        ? `Created ${targetPath} inside mounted volume (outside writable lid).`
        : `Created ${targetPath} inside the thin writable layer; lower image layers stayed locked.`;
      setWhatHappened(msg);
      setActiveLayerTarget(isVolume ? 'volume' : 'upper');
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    const echoMatch = cmd.match(/^echo\s+["']?(.+?)["']?\s*>\s*(\S+)$/);
    if (echoMatch) {
      const value = echoMatch[1];
      let targetPath = echoMatch[2];
      if (!targetPath.startsWith('/')) targetPath = `/app/${targetPath}`;
      const isVolume = targetPath.startsWith('/var/lib/app/data/');
      const whiteoutPath = `${getDirName(targetPath)}/.wh.${getBaseName(targetPath)}`;

      let wasCopyUp = false;
      setFsItems((prev) => {
        const cleaned = prev.filter((f) => f.path !== whiteoutPath);
        const lowerFile = cleaned.find((f) => f.path === targetPath && f.layer === 'lower');
        wasCopyUp = Boolean(lowerFile && !isVolume);
        const withoutSameLayer = cleaned.filter(
          (f) => !(f.path === targetPath && f.layer === (isVolume ? 'volume' : 'upper'))
        );
        return [
          ...withoutSameLayer,
          {
            path: targetPath,
            layer: isVolume ? 'volume' : 'upper',
            content: value,
            copiedUp: wasCopyUp,
          },
        ];
      });

      const msg = wasCopyUp
        ? `Copy-on-Write: copied ${targetPath} up to thin writable layer and wrote "${value}".`
        : `Wrote "${value}" to ${targetPath} inside writable layer.`;
      setWhatHappened(msg);
      setActiveLayerTarget(isVolume ? 'volume' : 'upper');
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    const rmMatch = cmd.match(/^rm(?:\s+-\w+)?\s+(\S+)$/);
    if (rmMatch) {
      let targetPath = rmMatch[1];
      if (!targetPath.startsWith('/')) targetPath = `/app/${targetPath}`;
      const isVolume = targetPath.startsWith('/var/lib/app/data/');
      const lowerExists = fsItems.some((f) => f.path === targetPath && f.layer === 'lower');
      const upperOrVolExists = fsItems.some(
        (f) => f.path === targetPath && (f.layer === 'upper' || f.layer === 'volume')
      );

      if (!lowerExists && !upperOrVolExists) {
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, `rm: cannot remove '${targetPath}': No such file`]);
        return;
      }

      if (isVolume) {
        setFsItems((prev) => prev.filter((f) => !(f.path === targetPath && f.layer === 'volume')));
        const msg = `Removed ${targetPath} from mounted volume.`;
        setWhatHappened(msg);
        setActiveLayerTarget('volume');
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }

      const whiteoutPath = `${getDirName(targetPath)}/.wh.${getBaseName(targetPath)}`;
      setFsItems((prev) => {
        const withoutUpper = prev.filter((f) => !(f.path === targetPath && f.layer === 'upper'));
        if (!lowerExists) return withoutUpper;
        if (withoutUpper.some((f) => f.path === whiteoutPath)) return withoutUpper;
        return [
          ...withoutUpper,
          {
            path: whiteoutPath,
            layer: 'upper',
            content: `Whiteout marker hiding lower-layer ${targetPath}`,
            deleted: true,
          },
        ];
      });

      const msg = lowerExists
        ? `Whiteout created: ${whiteoutPath} hides ${targetPath} in the merged view. Lower image file stays untouched.`
        : `Deleted ${targetPath} from thin writable layer.`;
      setWhatHappened(msg);
      setActiveLayerTarget('upper');
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    const helpMsg =
      'Supported: docker run -d --name <n> -p <host>:<cnt> --memory=<m> --cpus=<c> <img >, curl localhost:<port>, docker rm -f <n>, touch/echo/rm/ls, reset';
    setWhatHappened(helpMsg);
    setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, helpMsg]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(commandInput);
  };

  const visibleItems = useMemo(() => {
    const whiteoutTargets = new Set(
      fsItems
        .filter((f) => f.deleted && f.path.includes('/.wh.'))
        .map((f) => f.path.replace('/.wh.', '/'))
    );
    const upperPaths = new Set(
      fsItems.filter((f) => f.layer === 'upper' && !f.deleted).map((f) => f.path)
    );
    return fsItems.filter((item) => {
      if (activeLayerTarget === 'upper' && item.layer !== 'upper') return false;
      if (activeLayerTarget === 'lower' && item.layer !== 'lower') return false;
      if (activeLayerTarget === 'volume' && item.layer !== 'volume') return false;
      if (activeLayerTarget === 'all' && item.layer === 'lower') {
        if (whiteoutTargets.has(item.path) || upperPaths.has(item.path)) return false;
      }
      return true;
    });
  }, [fsItems, activeLayerTarget]);

  return (
    <div className="space-y-6">
      {/* Header Strip + Send Request + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-brand">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            Run &amp; Port Mapping Scene
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {container?.hostPort && (
            <button
              type="button"
              onClick={() => executeCommand(`curl localhost:${container.hostPort}`)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-brand-foreground transition-opacity hover:opacity-90 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{`Send HTTP request to :${container.hostPort}`}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => executeCommand('reset')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-surface px-4 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Host</span>
          </button>
        </div>
      </div>

      {/* RoughJS Run & Port Mapping Scene Canvas */}
      <RunSceneCanvas
        container={container}
        addedCount={stats.added}
        copiedUpCount={stats.copiedUp}
        whiteoutCount={stats.whiteouts}
        activeLayerTarget={activeLayerTarget}
        onSelectTarget={setActiveLayerTarget}
        packetPulse={packetPulse}
        trafficActive={trafficActive}
      />

      {/* One-Line "What just happened:" narration */}
      <p className="text-center text-sm leading-relaxed text-prose" aria-live="polite">
        <span className="mr-2 font-mono text-xs font-semibold uppercase tracking-wider text-brand">
          What just happened:
        </span>
        {whatHappened}
      </p>

      {/* Bottom Workspace: Interactive Terminal (Left) + Merged Filesystem Inspection (Right) */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-12">
        {/* Left: Runtime + Copy-on-Write Command Terminal */}
        <div className="min-w-0 space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-foreground">
              Interactive docker run &amp; container terminal
            </h3>
            <span className="font-mono text-xs text-muted-foreground">Simulated runtime</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_COMMANDS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setCommandInput(preset);
                  executeCommand(preset);
                }}
                className="min-h-[36px] max-w-full break-all rounded-lg bg-surface px-2.5 py-1.5 text-left font-mono text-xs text-foreground transition-colors hover:bg-brand-subtle hover:text-brand cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex min-w-0 gap-2">
            <label htmlFor="run-sim-cmd" className="sr-only">
              Run or container shell command
            </label>
            <input
              id="run-sim-cmd"
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder='docker run -d -p 8080:80 --memory=512m nginx or rm /app/README.md'
              className="min-h-[44px] min-w-0 flex-1 rounded-xl bg-code-bg px-3.5 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              className="min-h-[44px] shrink-0 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 cursor-pointer"
            >
              Run
            </button>
          </form>

          <div
            aria-live="polite"
            className="space-y-1.5 overflow-x-auto rounded-xl bg-zinc-950 p-3.5 font-mono text-xs text-zinc-200 dark:bg-zinc-900"
          >
            {terminalLog.map((line, idx) => (
              <div
                key={`${idx}-${line.slice(0, 12)}`}
                className={`break-words ${line.startsWith('$') ? 'text-amber-300' : 'text-zinc-300'}`}
              >
                {line}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Merged Filesystem Tree */}
        <div className="min-w-0 space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-brand" aria-hidden="true" />
              <h3 className="text-base font-semibold text-foreground">OverlayFS Merged View</h3>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter filesystem layers">
              {(['all', 'upper', 'lower', 'volume'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveLayerTarget(filter)}
                  className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    activeLayerTarget === filter
                      ? 'bg-brand text-brand-foreground'
                      : 'bg-surface text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <ul className="space-y-2">
            {visibleItems.map((item) => {
              const isWhiteout = Boolean(item.deleted);
              const badgeColor =
                item.layer === 'volume'
                  ? 'bg-success-subtle text-success'
                  : item.layer === 'upper'
                    ? isWhiteout
                      ? 'bg-danger-subtle text-danger'
                      : 'bg-warning-subtle text-warning'
                    : 'bg-surface text-muted-foreground';

              return (
                <li
                  key={`${item.layer}-${item.path}`}
                  className="flex flex-col gap-1 rounded-xl bg-surface/65 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {item.layer === 'volume' ? (
                        <HardDrive className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                      ) : isWhiteout ? (
                        <FileMinus className="h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                      ) : item.layer === 'upper' ? (
                        <FileCode2 className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                      ) : (
                        <Shield className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      )}
                      <span
                        className={`truncate font-mono text-xs font-medium ${
                          isWhiteout ? 'line-through text-danger' : 'text-foreground'
                        }`}
                      >
                        {item.path}
                      </span>
                    </div>
                    <p className="truncate pl-6 font-mono text-xs text-muted-foreground">{item.content}</p>
                  </div>

                  <span className={`shrink-0 self-start rounded-full px-2.5 py-0.5 text-xs font-medium sm:self-center ${badgeColor}`}>
                    {item.layer === 'volume'
                      ? 'volume'
                      : isWhiteout
                        ? 'whiteout (.wh.)'
                        : item.copiedUp
                          ? 'upperdir (copy-up)'
                          : item.layer === 'upper'
                            ? 'upperdir (new)'
                            : 'lower (read-only)'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
