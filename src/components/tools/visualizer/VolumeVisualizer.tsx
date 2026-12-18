import React, { useState } from 'react';
import { FolderOpen, HardDrive, Play, RotateCcw, Trash2 } from 'lucide-react';
import {
  VolumeSceneCanvas,
  type ActiveFileTransfer,
  type VolumeWriteTarget,
} from './VolumeSceneCanvas';
import { useDockerSimStore } from '@/stores/useDockerSimStore';

const INITIAL_VOL_FILES = ['seed.sql'];
const INITIAL_BIND_FILES = ['index.ts', 'app.css'];
const INITIAL_TMPFS_FILES = ['session.key'];

const QUICK_COMMANDS = [
  'echo "order=42" > /var/lib/postgresql/data/orders.sql',
  'echo "v2" > /app/src/routes.ts',
  'host-edit ./src/hotfix.ts',
  'echo "tok=abc" > /run/secrets/api.key',
  'docker rm -f api',
  'docker run -d --name api -v pgdata:/var/lib/postgresql/data -v ./src:/app/src postgres:16',
];

export function VolumeVisualizer() {
  const [containerState, setContainerState] = useState<'running' | 'stopped' | 'removed'>('running');
  const containerRunning = containerState === 'running';
  const [containerName, setContainerName] = useState('api');
  const [volumeName] = useState('pgdata');
  const [volumeFiles, setVolumeFiles] = useState<string[]>([...INITIAL_VOL_FILES]);
  const [bindFiles, setBindFiles] = useState<string[]>([...INITIAL_BIND_FILES]);
  const [tmpfsFiles, setTmpfsFiles] = useState<string[]>([...INITIAL_TMPFS_FILES]);
  const [activeTarget, setActiveTarget] = useState<VolumeWriteTarget>('volume');
  const [transfer, setTransfer] = useState<ActiveFileTransfer | null>(null);
  const [commandInput, setCommandInput] = useState(
    'echo "order=42" > /var/lib/postgresql/data/orders.sql'
  );
  const [whatHappened, setWhatHappened] = useState(
    'Mounted pgdata (named volume), ./src (two-way bind), and /run/secrets (memory-only tmpfs) into container api.'
  );
  const [terminalLog, setTerminalLog] = useState<string[]>([
    '$ docker run -d --name api -v pgdata:/var/lib/postgresql/data -v ./src:/app/src --tmpfs /run/secrets node-api:1.0',
    'All three storage tiers mounted. Save a file or remove the container to compare persistence.',
  ]);

  const triggerTransfer = (
    target: 'volume' | 'bind' | 'tmpfs',
    direction: 'to-host' | 'to-container',
    filename: string
  ) => {
    setActiveTarget(target);
    setTransfer({ seq: Date.now(), target, direction, filename });
  };

  const executeCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    if (cmd === 'reset' || cmd === 'clear') {
      setContainerState('running');
      setContainerName('api');
      setVolumeFiles([...INITIAL_VOL_FILES]);
      setBindFiles([...INITIAL_BIND_FILES]);
      setTmpfsFiles([...INITIAL_TMPFS_FILES]);
      setActiveTarget('volume');
      setTransfer(null);
      const msg = 'Reset Docker host storage to initial running container "api" with pgdata, ./src, and tmpfs.';
      setWhatHappened(msg);
      setTerminalLog(['$ reset', msg]);
      return;
    }

    if (cmd.startsWith('docker stop')) {
      setContainerState('stopped');
      useDockerSimStore.getState().runCommand(cmd);
      setTmpfsFiles([]);
      setTransfer(null);
      setActiveTarget('none');
      const msg = `Stopped "${containerName}" (Exited): tmpfs RAM cleared on stop, while named volume "${volumeName}" and bind mount "./src" stay safely on disk.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker rm')) {
      setContainerState('removed');
      useDockerSimStore.getState().runCommand(cmd);
      setTmpfsFiles([]);
      setTransfer(null);
      setActiveTarget('none');
      const msg = `Removed "${containerName}" via docker rm: tmpfs RAM and writable upperdir gone, while named volume "${volumeName}" and bind mount "./src" preserved every saved file.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker start')) {
      setContainerState('running');
      setActiveTarget('volume');
      const msg = `Restarted "${containerName}" cleanly with existing "${volumeName}" and "./src" still mounted.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('docker run')) {
      const matchName = cmd.match(/--name\s+(\S+)/);
      const nextName = matchName ? matchName[1] : 'api-new';
      setContainerName(nextName);
      setContainerState('running');
      useDockerSimStore.getState().runCommand(cmd);
      setTmpfsFiles([]);
      setActiveTarget('volume');
      const msg = `Started "${nextName}" and re-attached existing "${volumeName}" (${volumeFiles.length} file(s)) and "./src" (${bindFiles.length} file(s)). tmpfs started empty.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.startsWith('host-edit ')) {
      const file = cmd.slice(10).trim().split('/').pop() || 'host-edit.ts';
      setBindFiles((prev) => (prev.includes(file) ? prev : [...prev, file]));
      if (containerRunning) {
        triggerTransfer('bind', 'to-container', file);
      } else {
        setActiveTarget('bind');
      }
      const msg = `Host edited ./src/${file}: immediately visible inside container /app/src (two-way bind mount).`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    // In-container writes require container running
    if (!containerRunning) {
      const msg = `Error: container "${containerName}" is stopped/removed. Start it with "docker run ..." first.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    const writeMatch = cmd.match(/^(?:echo\s+["']?.+?["']?\s*>\s*|touch\s+)(\S+)$/);
    if (writeMatch) {
      const fullPath = writeMatch[1];
      const file = fullPath.split('/').pop() || 'file.dat';

      if (fullPath.includes('/var/lib/postgresql/data')) {
        setVolumeFiles((prev) => (prev.includes(file) ? prev : [...prev, file]));
        triggerTransfer('volume', 'to-host', file);
        const msg = `Saved ${file} inside container -> persisted safely on host inside /var/lib/docker/volumes/${volumeName}/_data.`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }

      if (fullPath.includes('/app/src')) {
        setBindFiles((prev) => (prev.includes(file) ? prev : [...prev, file]));
        triggerTransfer('bind', 'to-host', file);
        const msg = `Saved ${file} in container /app/src -> mirrored immediately in host ./src folder.`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }

      if (fullPath.includes('/run/secrets')) {
        setTmpfsFiles((prev) => (prev.includes(file) ? prev : [...prev, file]));
        triggerTransfer('tmpfs', 'to-host', file);
        const msg = `Saved ${file} into host RAM (tmpfs): fast and zero disk writes, but erased on container stop.`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }
    }

    const helpMsg =
      'Try: echo "data" > /var/lib/postgresql/data/orders.sql, echo "v2" > /app/src/routes.ts, host-edit ./src/hotfix.ts, echo "tok" > /run/secrets/api.key, docker rm -f api, or docker run ...';
    setWhatHappened(helpMsg);
    setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, helpMsg]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(commandInput);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!containerRunning}
            onClick={() => executeCommand('echo "order=42" > /var/lib/postgresql/data/orders.sql')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-brand-foreground disabled:opacity-45 hover:opacity-90 cursor-pointer"
          >
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save file in volume</span>
          </button>

          <button
            type="button"
            onClick={() => executeCommand('host-edit ./src/hotfix.ts')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-surface px-4 py-1.5 text-xs font-semibold text-foreground hover:bg-accent cursor-pointer"
          >
            <FolderOpen className="h-3.5 w-3.5 text-ch-02" aria-hidden="true" />
            <span>Edit on host (./src)</span>
          </button>

          <button
            type="button"
            disabled={!containerRunning}
            onClick={() => executeCommand('echo "tok=abc" > /run/secrets/api.key')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-surface px-4 py-1.5 text-xs font-semibold text-foreground disabled:opacity-45 hover:bg-accent cursor-pointer"
          >
            <span>Write secret to tmpfs</span>
          </button>

          {containerRunning ? (
            <button
              type="button"
              onClick={() => executeCommand(`docker rm -f ${containerName}`)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-danger-subtle px-4 py-1.5 text-xs font-semibold text-danger hover:opacity-90 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{`docker rm -f ${containerName}`}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                executeCommand(
                  'docker run -d --name api -v pgdata:/var/lib/postgresql/data -v ./src:/app/src postgres:16'
                )
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-success-subtle px-4 py-1.5 text-xs font-semibold text-success hover:opacity-90 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Recreate Container (docker run)</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => executeCommand('reset')}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-surface px-4 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {/* RoughJS Storage Canvas */}
      <VolumeSceneCanvas
        containerRunning={containerRunning}
        containerState={containerState}
        containerName={containerName}
        volumeName={volumeName}
        volumeFiles={volumeFiles}
        bindFiles={bindFiles}
        tmpfsFiles={tmpfsFiles}
        activeTarget={activeTarget}
        transfer={transfer}
      />

      {/* One-line "What just happened:" narration */}
      <p className="text-center text-sm leading-relaxed text-prose" aria-live="polite">
        <span className="mr-2 font-mono text-xs font-semibold uppercase tracking-wider text-brand">
          What just happened:
        </span>
        {whatHappened}
      </p>

      {/* Presets + Interactive Terminal */}
      <div className="space-y-4">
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
          <label htmlFor="volume-sim-cmd" className="sr-only">
            Run Docker storage command
          </label>
          <input
            id="volume-sim-cmd"
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder='echo "order=42" > /var/lib/postgresql/data/orders.sql or docker rm -f api'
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
    </div>
  );
}
