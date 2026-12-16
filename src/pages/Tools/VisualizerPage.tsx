import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Layers, Play, Terminal } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { BuildVisualizer } from '@/components/tools/visualizer/BuildVisualizer';
import { RunVisualizer } from '@/components/tools/visualizer/RunVisualizer';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

type VisualizerMode = 'build' | 'run';

export function VisualizerPage() {
  useDocumentTitle('Build & Run Visualizer - DockerLearn');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode: VisualizerMode = searchParams.get('mode') === 'run' ? 'run' : 'build';
  const [mode, setMode] = useState<VisualizerMode>(initialMode);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'build' || paramMode === 'run') {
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
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Flagship Interactive Visualizer
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Watch docker build and docker run work step by step
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            Switch between image assembly (BuildKit context transfer, layer caching, and file trees)
            and container startup (OverlayFS upperdir Copy-on-Write, namespaces, networking, and volumes).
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
        </div>

        <section aria-live="polite" className="rounded-3xl bg-surface/45 p-4 sm:p-8">
          {mode === 'build' ? <BuildVisualizer /> : <RunVisualizer />}
        </section>
      </div>
    </PageContainer>
  );
}
