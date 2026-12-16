import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FileCode2, FileMinus, FolderOpen, HardDrive, RotateCcw, Shield, Terminal } from 'lucide-react';
import {
  Arrow,
  Container,
  Host,
  Label,
  Layer,
  Lock,
  Network,
  SvgArrowDefs,
  Volume,
} from '@/components/illustrations/primitives';
import { useIsCompactDiagram } from '@/components/illustrations/useIllustrationLayout';
import { INITIAL_RUN_FS, type FsNodeItem } from './presets';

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

const PRESET_COMMANDS = [
  'touch /app/session.lock',
  'echo "v2" > /app/config.json',
  'rm /app/README.md',
  'echo "row=1" > /var/lib/app/data/seed.sql',
];

export function RunVisualizer() {
  const isCompact = useIsCompactDiagram();
  const prefersReducedMotion = useReducedMotion();
  const [fsItems, setFsItems] = useState<FsNodeItem[]>(() => cloneFs());
  const [commandInput, setCommandInput] = useState('touch /app/session.lock');
  const [lastEvent, setLastEvent] = useState<string>(
    'Container started from read-only image layers plus an empty thin writable upperdir.',
  );
  const [terminalLog, setTerminalLog] = useState<string[]>([
    '$ docker run -d --name api -p 3000:3000 -v pgdata:/var/lib/app/data --memory=512m --cpus=1 orders-api:1.0',
    'OverlayFS merged root mounted. Lower layers stay immutable; writes land in upperdir or pgdata volume.',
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
      setFsItems(cloneFs());
      setLastEvent('Reset writable upperdir and volume state to initial container boot.');
      setTerminalLog([
        '$ reset',
        'Container upperdir cleared. All lower image files remain untouched.',
      ]);
      setActiveLayerTarget('all');
      return;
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

      const eventMsg = isVolume
        ? `Created ${targetPath} directly inside named volume pgdata (persists if container stops).`
        : `Created ${targetPath} in container upperdir. Lower image layers did not change.`;
      setLastEvent(eventMsg);
      setActiveLayerTarget(isVolume ? 'volume' : 'upper');
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, eventMsg]);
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
          (f) => !(f.path === targetPath && f.layer === (isVolume ? 'volume' : 'upper')),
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

      const eventMsg = isVolume
        ? `Wrote "${value}" directly to volume pgdata at ${targetPath}.`
        : wasCopyUp
          ? `Copy-on-Write: copied ${targetPath} up to upperdir and wrote "${value}". Original lower layer stays frozen.`
          : `Wrote "${value}" to new upperdir file ${targetPath}.`;
      setLastEvent(eventMsg);
      setActiveLayerTarget(isVolume ? 'volume' : 'upper');
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, eventMsg]);
      return;
    }

    const rmMatch = cmd.match(/^rm(?:\s+-\w+)?\s+(\S+)$/);
    if (rmMatch) {
      let targetPath = rmMatch[1];
      if (!targetPath.startsWith('/')) targetPath = `/app/${targetPath}`;
      const isVolume = targetPath.startsWith('/var/lib/app/data/');
      const lowerExists = fsItems.some((f) => f.path === targetPath && f.layer === 'lower');
      const upperOrVolExists = fsItems.some(
        (f) => f.path === targetPath && (f.layer === 'upper' || f.layer === 'volume'),
      );

      if (!lowerExists && !upperOrVolExists) {
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, `rm: cannot remove '${targetPath}': No such file`]);
        return;
      }

      if (isVolume) {
        setFsItems((prev) => prev.filter((f) => !(f.path === targetPath && f.layer === 'volume')));
        const msg = `Removed ${targetPath} from named volume pgdata.`;
        setLastEvent(msg);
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
        : `Deleted ${targetPath} directly from container upperdir.`;
      setLastEvent(msg);
      setActiveLayerTarget('upper');
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    setTerminalLog((prev) => [
      ...prev.slice(-5),
      `$ ${cmd}`,
      'Supported commands: touch <path>, echo "text" > <path>, rm <path>, cat <path>, ls, reset',
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(commandInput);
  };

  const visibleItems = useMemo(() => {
    const whiteoutTargets = new Set(
      fsItems
        .filter((f) => f.deleted && f.path.includes('/.wh.'))
        .map((f) => f.path.replace('/.wh.', '/')),
    );
    return fsItems.filter((item) => {
      if (activeLayerTarget === 'upper' && item.layer !== 'upper') return false;
      if (activeLayerTarget === 'lower' && item.layer !== 'lower') return false;
      if (activeLayerTarget === 'volume' && item.layer !== 'volume') return false;
      return item.layer !== 'lower' || !whiteoutTargets.has(item.path) || activeLayerTarget === 'lower';
    });
  }, [fsItems, activeLayerTarget]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-800 dark:text-amber-300">
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              Simulated container runtime
            </span>
            <span className="text-xs text-muted-foreground">
              Copy-on-Write upperdir, namespaces, veth bridge &amp; volume mount
            </span>
          </div>
          <p className="text-sm text-foreground">{lastEvent}</p>
        </div>

        <button
          type="button"
          onClick={() => executeCommand('reset')}
          className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/70"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Container FS
        </button>
      </div>

      {/* Horizontal Illustrated Container Runtime Topology */}
      <figure
        aria-label="Simulated docker run architecture showing namespaces, OverlayFS writable upperdir, veth networking, and named volume"
        className="w-full overflow-x-auto rounded-2xl bg-surface/75 p-4 sm:p-6"
      >
        <svg
          viewBox={isCompact ? '0 0 420 640' : '0 0 960 420'}
          className="h-auto w-full min-w-0"
          role="img"
        >
          <SvgArrowDefs />
          {!isCompact ? (
            <Host x={16} y={16} width={928} height={388} title="Linux Host (Kernel 6.x + containerd-shim)">
              {/* Left: Running Container Box with built-in dashed writable lid */}
              <Container
                x={38}
                y={62}
                width={520}
                height={326}
                title="Running Container: api"
                subtitle="PID 1: node dist/server.js"
                writableLabel={`writable upperdir (+${stats.added} new, ${stats.copiedUp} copy-up, ${stats.whiteouts} .wh)`}
                active={activeLayerTarget === 'upper'}
                onClick={() => setActiveLayerTarget('upper')}
              />

              {/* Namespace & Cgroup Pills inside container */}
              <g transform="translate(56, 146)">
                <rect x={0} y={0} width={236} height={26} rx={6} fill="var(--background)" />
                <text x={10} y={17} fill="var(--foreground)" fontSize="13" fontWeight="600" fontFamily="var(--font-sans)">
                  Namespaces: PID / NET / MNT / UTS
                </text>
              </g>
              <g transform="translate(304, 146)">
                <rect x={0} y={0} width={234} height={26} rx={6} fill="var(--background)" />
                <text x={10} y={17} fill="var(--foreground)" fontSize="13" fontWeight="600" fontFamily="var(--font-sans)">
                  cgroups v2: 512m RAM | 1.0 CPU
                </text>
              </g>

              {/* Dashed Writable Upperdir Row */}
              <motion.g
                initial={prefersReducedMotion ? false : { opacity: 0.7 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
              >
                <Layer
                  x={56}
                  y={184}
                  width={482}
                  height={44}
                  label={`Writable upperdir (${stats.added} new, ${stats.copiedUp} copy-up, ${stats.whiteouts} .wh)`}
                  sizeLabel="read-write"
                  dashed
                  fill="var(--brand-subtle)"
                  stroke="var(--brand)"
                  active={activeLayerTarget === 'upper'}
                  onClick={() => setActiveLayerTarget('upper')}
                />
              </motion.g>

              {/* Locked Read-only Lower Layers */}
              <Layer
                x={56}
                y={236}
                width={482}
                height={42}
                label="Lower Layer 3: app files (/app/config.json, src)"
                sizeLabel="24 MB"
                locked
                active={activeLayerTarget === 'lower'}
                onClick={() => setActiveLayerTarget('lower')}
              />
              <Layer
                x={56}
                y={284}
                width={482}
                height={42}
                label="Lower Layer 2: node:20-alpine runtime"
                sizeLabel="112 MB"
                locked
                active={activeLayerTarget === 'lower'}
                onClick={() => setActiveLayerTarget('lower')}
              />
              <Layer
                x={56}
                y={332}
                width={482}
                height={42}
                label="Lower Layer 1: alpine:3.20 base OS"
                sizeLabel="7.4 MB"
                locked
                active={activeLayerTarget === 'lower'}
                onClick={() => setActiveLayerTarget('lower')}
              />

              {/* Right Column: Network & Volume */}
              <Arrow x1={558} y1={150} x2={618} y2={122} label="veth0" dashed animatePacket />
              <Network
                x={622}
                y={84}
                width={304}
                height={70}
                label="app-net"
                subnet="172.20.0.2"
              />
              <Label
                fromX={774}
                fromY={154}
                toX={774}
                toY={184}
                align="center"
                title="Published port :3000 -> :3000"
              />

              <Arrow x1={558} y1={274} x2={618} y2={252} label="mount" animatePacket />
              <Volume
                x={622}
                y={214}
                width={304}
                height={74}
                label="Volume: pgdata"
                sublabel={`/var/lib/app/data (${stats.volumeFiles} file${stats.volumeFiles === 1 ? '' : 's'})`}
                active={activeLayerTarget === 'volume'}
                onClick={() => setActiveLayerTarget('volume')}
              />

              <Label
                fromX={774}
                fromY={288}
                toX={774}
                toY={334}
                align="center"
                title="Volumes bypass OverlayFS upperdir"
                subtitle="Data persists even after docker rm api"
              />
            </Host>
          ) : (
            <Host x={12} y={12} width={396} height={614} title="Linux Host + Container Isolation">
              <Container
                x={26}
                y={58}
                width={368}
                height={338}
                title="Container: api"
                subtitle="PID / NET / MNT | 512m / 1.0 CPU"
                writableLabel={`upperdir (+${stats.added} | ${stats.copiedUp} cow | ${stats.whiteouts} .wh)`}
                active={activeLayerTarget === 'upper'}
                onClick={() => setActiveLayerTarget('upper')}
              />
              <Layer
                x={42}
                y={146}
                width={336}
                height={48}
                label={`Writable upperdir (+${stats.added} | ${stats.copiedUp} cow | ${stats.whiteouts} .wh)`}
                sizeLabel="R/W"
                dashed
                fill="var(--brand-subtle)"
                stroke="var(--brand)"
                active={activeLayerTarget === 'upper'}
                onClick={() => setActiveLayerTarget('upper')}
              />
              <Layer
                x={42}
                y={202}
                width={336}
                height={46}
                label="Lower: app + config.json"
                sizeLabel="24 MB"
                locked
                active={activeLayerTarget === 'lower'}
                onClick={() => setActiveLayerTarget('lower')}
              />
              <Layer
                x={42}
                y={256}
                width={336}
                height={46}
                label="Lower: node:20-alpine"
                sizeLabel="112 MB"
                locked
                active={activeLayerTarget === 'lower'}
                onClick={() => setActiveLayerTarget('lower')}
              />
              <Layer
                x={42}
                y={310}
                width={336}
                height={46}
                label="Lower: alpine:3.20 base"
                sizeLabel="7.4 MB"
                locked
                active={activeLayerTarget === 'lower'}
                onClick={() => setActiveLayerTarget('lower')}
              />
              <Arrow x1={210} y1={396} x2={210} y2={428} label="veth0" dashed animatePacket />
              <Network
                x={34}
                y={432}
                width={352}
                height={72}
                label="app-net"
                subnet="172.20.0.2 (:3000)"
              />
              <Arrow x1={210} y1={504} x2={210} y2={534} label="volume" animatePacket />
              <Volume
                x={34}
                y={538}
                width={352}
                height={72}
                label="Volume: pgdata"
                sublabel={`/var/lib/app/data (${stats.volumeFiles} file${stats.volumeFiles === 1 ? '' : 's'})`}
                active={activeLayerTarget === 'volume'}
                onClick={() => setActiveLayerTarget('volume')}
              />
            </Host>
          )}
        </svg>
      </figure>

      {/* Interactive Mini Prompt + Merged Filesystem Tree */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-12">
        {/* Left: Mini Shell Prompt */}
        <div className="min-w-0 space-y-4 rounded-2xl bg-surface/85 p-4 sm:p-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-foreground">Test Copy-on-Write inside container</h3>
            <span className="text-xs font-medium text-muted-foreground">Simulated sh</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESET_COMMANDS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setCommandInput(preset);
                  executeCommand(preset);
                }}
                className="min-h-[36px] max-w-full break-all rounded-lg bg-background px-2.5 py-1.5 text-left font-mono text-xs text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              >
                {preset}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex min-w-0 gap-2">
            <label htmlFor="run-sim-cmd" className="sr-only">
              Container filesystem command
            </label>
            <input
              id="run-sim-cmd"
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder='touch /app/test.txt or rm /app/README.md'
              className="min-h-[44px] min-w-0 flex-1 rounded-xl bg-background px-3.5 py-2 font-mono text-sm text-foreground outline-none ring-1 ring-inset ring-foreground/10 focus:ring-primary"
            />
            <button
              type="submit"
              className="min-h-[44px] shrink-0 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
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
        <div className="min-w-0 space-y-4 rounded-2xl bg-surface/85 p-4 sm:p-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-primary" aria-hidden="true" />
              <h3 className="text-base font-semibold text-foreground">OverlayFS Merged Filesystem</h3>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter filesystem layers">
              {(['all', 'upper', 'lower', 'volume'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveLayerTarget(filter)}
                  className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    activeLayerTarget === filter
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background text-muted-foreground hover:text-foreground'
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
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : item.layer === 'upper'
                    ? isWhiteout
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'bg-muted text-muted-foreground';

              return (
                <li
                  key={`${item.layer}-${item.path}`}
                  className="flex flex-col gap-1 rounded-xl bg-background/90 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {item.layer === 'volume' ? (
                        <HardDrive className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : isWhiteout ? (
                        <FileMinus className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                      ) : item.layer === 'upper' ? (
                        <FileCode2 className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      ) : (
                        <Shield className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      )}
                      <span
                        className={`truncate font-mono text-xs font-medium ${
                          isWhiteout ? 'line-through text-rose-700 dark:text-rose-300' : 'text-foreground'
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

      {/* Tiny inline legend reusing Lock glyph visually */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
            <Lock x={2} y={2} />
          </svg>
          Read-only image layer
        </span>
        <span>Dashed top layer: container upperdir (ephemeral)</span>
        <span>Green mount: named volume (persists after container removal)</span>
      </div>
    </div>
  );
}
