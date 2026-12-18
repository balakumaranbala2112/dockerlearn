import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Boxes, Cloud, HardDrive, Layers, Network, Play, Terminal } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { BuildVisualizer } from '@/components/tools/visualizer/BuildVisualizer';
import { ComposeVisualizer } from '@/components/tools/visualizer/ComposeVisualizer';
import { NetworkVisualizer } from '@/components/tools/visualizer/NetworkVisualizer';
import { RegistryVisualizer } from '@/components/tools/visualizer/RegistryVisualizer';
import { RunVisualizer } from '@/components/tools/visualizer/RunVisualizer';
import { VolumeVisualizer } from '@/components/tools/visualizer/VolumeVisualizer';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';

type VisualizerMode = 'build' | 'run' | 'network' | 'volume' | 'compose' | 'registry';

export function VisualizerPage() {
  useDocumentTitle(
    'Build & Run Visualizer | DockerLearn',
    'Visualize docker build layer caching, container copy-on-write filesystems, bridge networking, volumes, Compose, and registries.',
    {
      canonicalPath: '/tools/visualizer',
      jsonLd: buildPageResourceJsonLd({
        name: 'Docker Build & Run Visualizer',
        description:
          'Interactive browser visualization of docker build, docker run, networking, volumes, Compose, and image registries.',
        path: '/tools/visualizer',
      }),
    },
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const param = searchParams.get('mode');
  const initialMode: VisualizerMode =
    param === 'run'
      ? 'run'
      : param === 'network'
        ? 'network'
        : param === 'volume'
          ? 'volume'
          : param === 'compose'
            ? 'compose'
            : param === 'registry'
              ? 'registry'
              : 'build';
  const [mode, setMode] = useState<VisualizerMode>(initialMode);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (
      paramMode === 'build' ||
      paramMode === 'run' ||
      paramMode === 'network' ||
      paramMode === 'volume' ||
      paramMode === 'compose' ||
      paramMode === 'registry'
    ) {
      setMode(paramMode);
    }
  }, [searchParams]);

  const selectMode = (next: VisualizerMode) => {
    setMode(next);
    setSearchParams({ mode: next }, { replace: true });
  };

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/tools"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Playground
          </Link>

          <Link
            to="/tools/terminal"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/70"
          >
            <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
            Open Simulated Terminal
          </Link>
        </div>

        <header className="max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Flagship Interactive Visualizer
            </p>
            <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
              Simulated Browser Sandbox
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Watch docker build and docker run work step by step
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            Switch between image assembly (BuildKit context transfer, layer caching, and file trees)
            and container startup (OverlayFS upperdir Copy-on-Write, namespaces, networking, and volumes).
            No local Docker daemon required; all actions below run in an interactive simulation.
          </p>
        </header>

        {/* Borderless tonal mode switcher */}
        <div
          role="tablist"
          aria-label="Visualizer mode"
          className="inline-flex flex-wrap gap-2 rounded-2xl bg-surface p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'build'}
            onClick={() => selectMode('build')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              mode === 'build'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            What happens when you docker build
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'run'}
            onClick={() => selectMode('run')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              mode === 'run'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            What happens when you docker run
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'network'}
            onClick={() => selectMode('network')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              mode === 'network'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Network className="h-4 w-4" aria-hidden="true" />
            Networks &amp; internet
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'volume'}
            onClick={() => selectMode('volume')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              mode === 'volume'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <HardDrive className="h-4 w-4" aria-hidden="true" />
            Volumes &amp; storage
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'compose'}
            onClick={() => selectMode('compose')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              mode === 'compose'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Boxes className="h-4 w-4" aria-hidden="true" />
            Docker Compose
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'registry'}
            onClick={() => selectMode('registry')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              mode === 'registry'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Cloud className="h-4 w-4" aria-hidden="true" />
            Registry push &amp; pull
          </button>
        </div>

        <section aria-live="polite" className="pt-2">
          {mode === 'build' ? (
            <BuildVisualizer />
          ) : mode === 'run' ? (
            <RunVisualizer />
          ) : mode === 'network' ? (
            <NetworkVisualizer />
          ) : mode === 'volume' ? (
            <VolumeVisualizer />
          ) : mode === 'compose' ? (
            <ComposeVisualizer />
          ) : (
            <RegistryVisualizer />
          )}
        </section>
      </div>
    </PageContainer>
  );
}
