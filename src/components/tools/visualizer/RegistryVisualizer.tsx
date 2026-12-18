import React, { useState } from 'react';
import { Download, Layers, RotateCcw, Tag, Trash2, UploadCloud } from 'lucide-react';
import {
  RegistrySceneCanvas,
  type LayerTransferStatus,
  type SimImageLayer,
} from './RegistrySceneCanvas';

const BASE_LAYER: SimImageLayer = {
  id: 'base',
  digest: 'sha256:a1b2c3',
  label: 'debian:bookworm-slim',
  sizeLabel: '42 MB',
  sizeMb: 42,
  accent: 'var(--ch-01)',
  fill: 'var(--ch-01-subtle)',
};

const RUNTIME_LAYER: SimImageLayer = {
  id: 'runtime',
  digest: 'sha256:d4e5f6',
  label: 'node:20 + deps',
  sizeLabel: '38 MB',
  sizeMb: 38,
  accent: 'var(--ch-03)',
  fill: 'var(--ch-03-subtle)',
};

const APP_V1_LAYER: SimImageLayer = {
  id: 'app-1.0',
  digest: 'sha256:77ab10',
  label: 'COPY ./src (app v1.0)',
  sizeLabel: '4.2 MB',
  sizeMb: 4.2,
  accent: 'var(--brand)',
  fill: 'var(--brand-subtle)',
};

const APP_V1_1_LAYER: SimImageLayer = {
  id: 'app-1.1',
  digest: 'sha256:99cd11',
  label: 'COPY ./src (app v1.1)',
  sizeLabel: '4.4 MB',
  sizeMb: 4.4,
  accent: 'var(--ch-07)',
  fill: 'var(--ch-07-subtle)',
};

const QUICK_COMMANDS = [
  'docker push acme/api:1.0',
  'docker tag acme/api:1.0 acme/api:latest && docker push acme/api:latest',
  'edit app && docker build -t acme/api:1.1 .',
  'docker push acme/api:1.1',
  'clear-local',
  'docker pull acme/api:1.1',
];

export function RegistryVisualizer() {
  const [localLayers, setLocalLayers] = useState<SimImageLayer[]>([
    BASE_LAYER,
    RUNTIME_LAYER,
    APP_V1_LAYER,
  ]);
  const [registryBlobs, setRegistryBlobs] = useState<SimImageLayer[]>([]);
  const [localTags, setLocalTags] = useState<string[]>(['acme/api:1.0']);
  const [registryTags, setRegistryTags] = useState<{ tag: string; manifest: string }[]>([]);
  const [layerStatuses, setLayerStatuses] = useState<Record<string, LayerTransferStatus>>({
    base: 'idle',
    runtime: 'idle',
    'app-1.0': 'idle',
  });
  const [transferDirection, setTransferDirection] = useState<'idle' | 'push' | 'pull' | 'tag-only'>(
    'idle'
  );
  const [transferSeq, setTransferSeq] = useState(0);
  const [stats, setStats] = useState({ transferredMb: 0, skippedMb: 0 });
  const [commandInput, setCommandInput] = useState('docker push acme/api:1.0');
  const [whatHappened, setWhatHappened] = useState(
    'Local image acme/api:1.0 has 3 immutable layers (84.2 MB total). Push it to upload blobs to the registry.'
  );
  const [terminalLog, setTerminalLog] = useState<string[]>([
    '$ docker build -t acme/api:1.0 .',
    'Built acme/api:1.0 locally (42 MB base + 38 MB runtime + 4.2 MB app).',
  ]);

  const handlePushTag = (targetRef: string) => {
    if (localLayers.length === 0) {
      const msg = `An image does not exist locally with the tag: ${targetRef} (local daemon cache cleared). Run "docker pull" or "reset" first.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ docker push ${targetRef}`, msg]);
      return;
    }
    const tagPart = targetRef.includes(':') ? `:${targetRef.split(':')[1]}` : ':latest';
    const isV11 = tagPart === ':1.1' || (tagPart === ':latest' && localLayers.some((l) => l.id === 'app-1.1'));
    const sourceLayers = isV11
      ? [BASE_LAYER, RUNTIME_LAYER, APP_V1_1_LAYER]
      : [BASE_LAYER, RUNTIME_LAYER, APP_V1_LAYER];

    const existingIds = new Set(registryBlobs.map((b) => b.id));
    const nextStatuses: Record<string, LayerTransferStatus> = {};
    const newBlobs: SimImageLayer[] = [...registryBlobs];
    let uploadedMb = 0;
    let skippedMb = 0;

    for (const layer of sourceLayers) {
      if (existingIds.has(layer.id)) {
        nextStatuses[layer.id] = 'skipped';
        skippedMb += layer.sizeMb;
      } else {
        nextStatuses[layer.id] = 'uploaded';
        newBlobs.push(layer);
        existingIds.add(layer.id);
        uploadedMb += layer.sizeMb;
      }
    }

    const manifestName = isV11 ? 'm2' : 'm1';
    const updatedRegTags = [
      ...registryTags.filter((t) => t.tag !== tagPart),
      { tag: tagPart, manifest: manifestName },
    ];

    setRegistryBlobs(newBlobs);
    setRegistryTags(updatedRegTags);
    setLayerStatuses(nextStatuses);
    setTransferDirection(uploadedMb === 0 ? 'tag-only' : 'push');
    setTransferSeq((s) => s + 1);
    setStats({
      transferredMb: Number(uploadedMb.toFixed(1)),
      skippedMb: Number(skippedMb.toFixed(1)),
    });

    const msg =
      uploadedMb === 0
        ? `Pushed ${targetRef}: all layers (${skippedMb.toFixed(1)} MB) already existed in registry! Only 1 KB manifest pointer uploaded.`
        : skippedMb > 0
          ? `Pushed ${targetRef}: skipped ${skippedMb.toFixed(1)} MB of shared base/runtime layers, uploaded ONLY ${uploadedMb.toFixed(1)} MB new app layer!`
          : `Pushed ${targetRef}: uploaded ${uploadedMb.toFixed(1)} MB across 3 layers and created manifest ${manifestName}.`;
    setWhatHappened(msg);
    setTerminalLog((prev) => [...prev.slice(-5), `$ docker push ${targetRef}`, msg]);
  };

  const handleRebuildV11AndPush = () => {
    const nextLocal = [BASE_LAYER, RUNTIME_LAYER, APP_V1_1_LAYER];
    setLocalLayers(nextLocal);
    setLocalTags((prev) => (prev.includes('acme/api:1.1') ? prev : [...prev, 'acme/api:1.1']));

    // Ensure v1.0 base/runtime already exist if user clicked directly
    const baseRegistry =
      registryBlobs.length > 0 ? registryBlobs : [BASE_LAYER, RUNTIME_LAYER, APP_V1_LAYER];
    const baseRegTags =
      registryTags.length > 0 ? registryTags : [{ tag: ':1.0', manifest: 'm1' }];

    const existingIds = new Set(baseRegistry.map((b) => b.id));
    const nextStatuses: Record<string, LayerTransferStatus> = {};
    const finalBlobs = [...baseRegistry];
    let uploadedMb = 0;
    let skippedMb = 0;

    for (const layer of nextLocal) {
      if (existingIds.has(layer.id)) {
        nextStatuses[layer.id] = 'skipped';
        skippedMb += layer.sizeMb;
      } else {
        nextStatuses[layer.id] = 'uploaded';
        finalBlobs.push(layer);
        existingIds.add(layer.id);
        uploadedMb += layer.sizeMb;
      }
    }

    setRegistryBlobs(finalBlobs);
    setRegistryTags([...baseRegTags.filter((t) => t.tag !== ':1.1'), { tag: ':1.1', manifest: 'm2' }]);
    setLayerStatuses(nextStatuses);
    setTransferDirection('push');
    setTransferSeq((s) => s + 1);
    setStats({
      transferredMb: Number(uploadedMb.toFixed(1)),
      skippedMb: Number(skippedMb.toFixed(1)),
    });

    const msg = `Rebuilt acme/api:1.1 and pushed: 80 MB (base + runtime) matched SHA256 digests and skipped! Uploaded only 4.4 MB.`;
    setWhatHappened(msg);
    setTerminalLog((prev) => [
      ...prev.slice(-5),
      '$ edit app && docker build -t acme/api:1.1 . && docker push acme/api:1.1',
      msg,
    ]);
  };

  const handlePull = (targetRef: string) => {
    const tagPart = targetRef.includes(':') ? `:${targetRef.split(':')[1]}` : ':1.0';
    const wantV11 = tagPart === ':1.1';
    const targetLayers = wantV11
      ? [BASE_LAYER, RUNTIME_LAYER, APP_V1_1_LAYER]
      : [BASE_LAYER, RUNTIME_LAYER, APP_V1_LAYER];

    // Seed registry automatically if empty so pull always demonstrates clearly
    const regBlobs =
      registryBlobs.length > 0
        ? registryBlobs
        : wantV11
          ? [BASE_LAYER, RUNTIME_LAYER, APP_V1_LAYER, APP_V1_1_LAYER]
          : [BASE_LAYER, RUNTIME_LAYER, APP_V1_LAYER];
    const regTags =
      registryTags.length > 0
        ? registryTags
        : wantV11
          ? [
              { tag: ':1.0', manifest: 'm1' },
              { tag: ':1.1', manifest: 'm2' },
            ]
          : [{ tag: ':1.0', manifest: 'm1' }];

    const localIds = new Set(localLayers.map((l) => l.id));
    const nextStatuses: Record<string, LayerTransferStatus> = {};
    let pulledMb = 0;
    let skippedMb = 0;

    for (const layer of targetLayers) {
      if (localIds.has(layer.id)) {
        nextStatuses[layer.id] = 'skipped';
        skippedMb += layer.sizeMb;
      } else {
        nextStatuses[layer.id] = 'pulled';
        pulledMb += layer.sizeMb;
      }
    }

    setRegistryBlobs(regBlobs);
    setRegistryTags(regTags);
    setLocalLayers(targetLayers);
    setLocalTags((prev) => (prev.includes(targetRef) ? prev : [...prev, targetRef]));
    setLayerStatuses(nextStatuses);
    setTransferDirection('pull');
    setTransferSeq((s) => s + 1);
    setStats({
      transferredMb: Number(pulledMb.toFixed(1)),
      skippedMb: Number(skippedMb.toFixed(1)),
    });

    const msg =
      pulledMb === 0
        ? `Pulled ${targetRef}: every layer already cached locally (${skippedMb.toFixed(1)} MB skipped, 0 B downloaded)!`
        : skippedMb > 0
          ? `Pulled ${targetRef}: reused ${skippedMb.toFixed(1)} MB local base layers and downloaded only ${pulledMb.toFixed(1)} MB missing app layer.`
          : `Pulled ${targetRef} onto empty host: downloaded all ${pulledMb.toFixed(1)} MB across 3 read-only layers.`;
    setWhatHappened(msg);
    setTerminalLog((prev) => [...prev.slice(-5), `$ docker pull ${targetRef}`, msg]);
  };

  const executeCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    if (cmd === 'reset' || cmd === 'clear') {
      setLocalLayers([BASE_LAYER, RUNTIME_LAYER, APP_V1_LAYER]);
      setRegistryBlobs([]);
      setLocalTags(['acme/api:1.0']);
      setRegistryTags([]);
      setLayerStatuses({ base: 'idle', runtime: 'idle', 'app-1.0': 'idle' });
      setTransferDirection('idle');
      setStats({ transferredMb: 0, skippedMb: 0 });
      const msg = 'Reset local daemon and registry: ready to push acme/api:1.0.';
      setWhatHappened(msg);
      setTerminalLog(['$ reset', msg]);
      return;
    }

    if (cmd === 'clear-local' || cmd === 'docker rmi --all') {
      setLocalLayers([]);
      setLocalTags([]);
      setLayerStatuses({});
      setTransferDirection('idle');
      const msg = 'Cleared local Docker image cache. Registry keeps all pushed blobs and tags safely.';
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.includes('edit app') || cmd.includes('docker build -t acme/api:1.1')) {
      setLocalLayers([BASE_LAYER, RUNTIME_LAYER, APP_V1_1_LAYER]);
      setLocalTags((prev) => (prev.includes('acme/api:1.1') ? prev : [...prev, 'acme/api:1.1']));
      setLayerStatuses({
        base: registryBlobs.some((b) => b.id === 'base') ? 'skipped' : 'idle',
        runtime: registryBlobs.some((b) => b.id === 'runtime') ? 'skipped' : 'idle',
        'app-1.1': 'idle',
      });
      setTransferDirection('idle');
      const msg = 'Built acme/api:1.1 locally: Base OS (42 MB) and Runtime (38 MB) stayed unchanged; only app layer changed.';
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    if (cmd.includes('docker tag acme/api:1.0 acme/api:latest')) {
      setLocalTags((prev) => (prev.includes('acme/api:latest') ? prev : [...prev, 'acme/api:latest']));
      if (cmd.includes('docker push acme/api:latest')) {
        handlePushTag('acme/api:latest');
        return;
      }
      const msg = 'Tagged acme/api:1.0 -> acme/api:latest locally (points to the exact same layer SHA256 digests).';
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    const pushMatch = cmd.match(/^docker\s+push\s+(\S+)/);
    if (pushMatch) {
      handlePushTag(pushMatch[1]);
      return;
    }

    const pullMatch = cmd.match(/^docker\s+pull\s+(\S+)/);
    if (pullMatch) {
      handlePull(pullMatch[1]);
      return;
    }

    const msg =
      'Try: "docker push acme/api:1.0", "docker tag acme/api:1.0 acme/api:latest && docker push acme/api:latest", "docker push acme/api:1.1", or "docker pull acme/api:1.1".';
    setWhatHappened(msg);
    setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(commandInput);
  };

  return (
    <div className="space-y-4">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handlePushTag('acme/api:1.0')}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
            Push acme/api:1.0
          </button>

          <button
            type="button"
            onClick={() => {
              setLocalTags((prev) =>
                prev.includes('acme/api:latest') ? prev : [...prev, 'acme/api:latest']
              );
              handlePushTag('acme/api:latest');
            }}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/70"
          >
            <Tag className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Tag :latest &amp; push (0 B)
          </button>

          <button
            type="button"
            onClick={handleRebuildV11AndPush}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/70"
          >
            <Layers className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            Rebuild :1.1 &amp; push (4.4 MB only)
          </button>

          <button
            type="button"
            onClick={() => {
              setLocalLayers([]);
              setLocalTags([]);
              setLayerStatuses({});
              setTransferDirection('idle');
              setWhatHappened('Local cache cleared! Click Pull :1.1 to download from Registry.');
            }}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/70"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear local cache
          </button>

          <button
            type="button"
            onClick={() => handlePull('acme/api:1.1')}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/70"
          >
            <Download className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Pull :1.1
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

      {/* Inline Bandwidth & Deduplication Readout */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span>
          Network transferred:{' '}
          <strong className="font-mono text-foreground">{stats.transferredMb} MB</strong>
        </span>
        <span>
          Shared layers skipped:{' '}
          <strong className="font-mono text-success">{stats.skippedMb} MB</strong>
        </span>
        <span>
          Unique registry blobs:{' '}
          <strong className="font-mono text-foreground">{registryBlobs.length}</strong>
        </span>
      </div>

      {/* RoughJS Registry Canvas */}
      <div className="overflow-hidden">
        <RegistrySceneCanvas
          localLayers={localLayers}
          registryBlobs={registryBlobs}
          localTags={localTags}
          registryTags={registryTags}
          layerStatuses={layerStatuses}
          transferDirection={transferDirection}
          transferSeq={transferSeq}
        />
      </div>

      {/* What Just Happened */}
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

      {/* Mini Registry Command Prompt */}
      <div className="rounded-2xl bg-surface p-4 sm:p-5">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="min-w-0 space-y-2.5 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Try a registry command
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
              <label htmlFor="registry-sim-cmd" className="sr-only">
                Type a Docker Registry command
              </label>
              <input
                id="registry-sim-cmd"
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder="docker push acme/api:1.0"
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
