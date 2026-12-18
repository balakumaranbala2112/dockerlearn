import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  FileEdit,
  Layers,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

type TriggerEvent = 'source' | 'deps' | 'readme';

interface LayerInstruction {
  id: string;
  instruction: string;
  dependsOn: 'base' | 'deps' | 'source' | 'none';
  seconds: number;
  note: string;
}

const PRESETS: Record<string, { label: string; steps: LayerInstruction[] }> = {
  naive: {
    label: 'Broken Cache Order (COPY . . First)',
    steps: [
      { id: 'from', instruction: 'FROM node:20-alpine', dependsOn: 'base', seconds: 2, note: 'Pulls cached base image.' },
      { id: 'workdir', instruction: 'WORKDIR /app', dependsOn: 'none', seconds: 0.2, note: 'Sets working directory.' },
      { id: 'copy-all', instruction: 'COPY . .', dependsOn: 'source', seconds: 1.5, note: 'Copies BOTH source files and package.json together!' },
      { id: 'npm', instruction: 'RUN npm ci', dependsOn: 'deps', seconds: 42, note: 'Downloads & installs every npm package.' },
      { id: 'build', instruction: 'RUN npm run build', dependsOn: 'source', seconds: 8, note: 'Compiles TypeScript/Vite bundle.' },
      { id: 'cmd', instruction: 'CMD ["node", "dist/server.js"]', dependsOn: 'none', seconds: 0.1, note: 'Metadata startup instruction.' },
    ],
  },
  optimized: {
    label: 'Cache-Optimized (Manifest First)',
    steps: [
      { id: 'from', instruction: 'FROM node:20-alpine', dependsOn: 'base', seconds: 2, note: 'Cached base image.' },
      { id: 'workdir', instruction: 'WORKDIR /app', dependsOn: 'none', seconds: 0.2, note: 'Metadata working directory.' },
      { id: 'copy-pkg', instruction: 'COPY package.json package-lock.json ./', dependsOn: 'deps', seconds: 0.3, note: 'Watches ONLY dependency manifest files.' },
      { id: 'npm', instruction: 'RUN npm ci', dependsOn: 'deps', seconds: 42, note: 'Reused whenever package.json is unchanged!' },
      { id: 'copy-src', instruction: 'COPY src ./src', dependsOn: 'source', seconds: 0.8, note: 'Copies frequently edited app code AFTER installs.' },
      { id: 'build', instruction: 'RUN npm run build', dependsOn: 'source', seconds: 8, note: 'Rebuilds only application code.' },
      { id: 'cmd', instruction: 'CMD ["node", "dist/server.js"]', dependsOn: 'none', seconds: 0.1, note: 'Runtime command.' },
    ],
  },
};

export function CacheSimulatorPage() {
  useDocumentTitle('Layer Cache Simulator | DockerLearn');
  const [steps, setSteps] = useState<LayerInstruction[]>(PRESETS.naive.steps);
  const [editedEvent, setEditedEvent] = useState<TriggerEvent>('source');

  const moveStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setSteps(copy);
  };

  const seenCopyIdx = steps.findIndex(
    (s) => s.instruction.startsWith('COPY package') || s.instruction === 'COPY . .'
  );
  const seenSrcIdx = steps.findIndex(
    (s) => s.instruction.startsWith('COPY src') || s.instruction === 'COPY . .'
  );
  const hasIgnoreAll = steps.every((s) => s.instruction !== 'COPY . .');

  let cascadeInvalidated = false;
  let totalRebuildSec = 0;

  const evaluated = steps.map((step, idx) => {
    const missingManifestOrder =
      step.instruction === 'RUN npm ci' && (seenCopyIdx === -1 || idx < seenCopyIdx);
    const missingSourceOrder =
      step.instruction === 'RUN npm run build' && (seenSrcIdx === -1 || idx < seenSrcIdx);

    if (missingManifestOrder || missingSourceOrder) {
      return {
        ...step,
        status: 'error' as const,
        errorReason: missingManifestOrder
          ? 'Build error: package.json has not been copied into /app yet.'
          : 'Build error: source files have not been copied into /app yet.',
      };
    }

    const directlyChanged =
      (editedEvent === 'source' && step.dependsOn === 'source') ||
      (editedEvent === 'deps' && (step.dependsOn === 'deps' || step.instruction === 'COPY . .')) ||
      (editedEvent === 'readme' && !hasIgnoreAll && step.instruction === 'COPY . .');

    let status: 'hit' | 'changed' | 'cascade' = 'hit';
    if (directlyChanged) {
      cascadeInvalidated = true;
      status = 'changed';
    } else if (cascadeInvalidated) {
      status = 'cascade';
    }

    if (status !== 'hit') {
      totalRebuildSec += step.seconds;
    }

    return { ...step, status, errorReason: undefined };
  });

  const hitCount = evaluated.filter((s) => s.status === 'hit').length;
  const errorCount = evaluated.filter((s) => s.status === 'error').length;

  return (
    <PageContainer>
      <div className="mb-6 space-y-2 pb-6">
        <Link
          to="/tools"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Interactive Tools
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand" className="font-mono">
            BuildKit Cache Visualizer
          </Badge>
          <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
            Simulated Browser Sandbox
          </span>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Dockerfile Layer Cache Simulator
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Reorder Dockerfile instructions and simulate file edits to see why copying{' '}
          <code className="font-mono">package.json</code> before application code slashes rebuild
          times from ~50 seconds down to ~9 seconds.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <FileEdit className="h-4 w-4 text-brand" />
                <span>1. Simulate a File Edit</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(
                [
                  { id: 'source', label: 'Edit src/server.ts (daily code edit)', sub: 'Invalidates steps referencing source code' },
                  { id: 'deps', label: 'Update package.json (new library)', sub: 'Invalidates manifest copy + install steps' },
                  {
                    id: 'readme',
                    label: 'Edit README.md',
                    sub: hasIgnoreAll
                      ? 'Excluded cleanly by .dockerignore -> all cached'
                      : 'COPY . . pulls README.md in unless ignored -> busts cache!',
                  },
                ] as const
              ).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setEditedEvent(ev.id)}
                  className={cn(
                    'w-full rounded-lg border p-3 text-left transition-colors cursor-pointer',
                    editedEvent === ev.id
                      ? 'border-brand bg-brand-subtle/40 text-foreground'
                      : 'border-border bg-background hover:bg-surface text-prose'
                  )}
                >
                  <div className="text-xs font-semibold text-foreground">{ev.label}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{ev.sub}</div>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Layers className="h-4 w-4 text-brand" />
                <span>2. Load Preset Order</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => setSteps(PRESETS.naive.steps)}
              >
                <RotateCcw className="h-3.5 w-3.5 text-danger" />
                {PRESETS.naive.label}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => setSteps(PRESETS.optimized.steps)}
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                {PRESETS.optimized.label}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-brand/30 bg-brand-subtle/20">
            <CardContent className="p-4 space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Estimated Build Time
              </div>
              <div className="font-mono text-2xl font-bold text-foreground">
                {totalRebuildSec.toFixed(1)}s
              </div>
              <div className="text-xs text-prose">
                {errorCount > 0
                  ? `${errorCount} invalid order error(s) detected`
                  : `${hitCount} / ${steps.length} layers reused from cache`}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-8">
          <Card>
            <CardHeader className=" bg-surface/60 py-3">
              <CardTitle className="flex items-center justify-between text-sm">
                <span>Dockerfile Execution Pipeline (Reorder With Arrows)</span>
                <span className="font-mono text-xs text-muted-foreground">
                  Top-to-bottom cascade rule
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {evaluated.map((step, idx) => (
                <div
                  key={`${step.id}-${idx}`}
                  className={cn(
                    'flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center',
                    step.status === 'hit' && 'bg-success-subtle/15',
                    step.status === 'changed' && 'bg-warning-subtle/30',
                    step.status === 'cascade' && 'bg-danger-subtle/20',
                    step.status === 'error' && 'bg-danger-subtle/40'
                  )}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">#{idx + 1}</span>
                      <code className="font-mono text-xs sm:text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                        {step.instruction}
                      </code>
                    </div>
                    <p className={cn('text-xs', step.status === 'error' ? 'font-medium text-danger' : 'text-muted-foreground')}>
                      {step.errorReason ?? step.note}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        'font-mono text-xs gap-1',
                        step.status === 'hit' && 'border-success/50 text-success',
                        step.status === 'changed' && 'border-warning/60 text-warning',
                        (step.status === 'cascade' || step.status === 'error') && 'border-danger/60 text-danger'
                      )}
                    >
                      {step.status === 'error' ? (
                        <>BUILD ERROR</>
                      ) : step.status === 'hit' ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          CACHED (0s)
                        </>
                      ) : step.status === 'changed' ? (
                        <>
                          <RefreshCw className="h-3 w-3" />
                          REBUILD ({step.seconds}s)
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-3 w-3" />
                          CASCADE ({step.seconds}s)
                        </>
                      )}
                    </Badge>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Move ${step.instruction} up`}
                        disabled={idx === 0}
                        onClick={() => moveStep(idx, -1)}
                        className="rounded border border-border bg-background p-1 text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${step.instruction} down`}
                        disabled={idx === steps.length - 1}
                        onClick={() => moveStep(idx, 1)}
                        className="rounded border border-border bg-background p-1 text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
