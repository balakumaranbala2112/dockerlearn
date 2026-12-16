import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Lock,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { BUILD_PRESETS } from './presets';
import { useLearningStore, type PreferredStack } from '@/stores/useLearningStore';
import { Arrow, Layer, SvgArrowDefs } from '@/components/illustrations/primitives';
import { cn } from '@/lib/utils';

const STACK_OPTIONS: { id: PreferredStack; label: string }[] = [
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
  { id: 'go', label: 'Go' },
];

export function BuildVisualizer() {
  const preferredStack = useLearningStore((s) => s.preferredStack);
  const setPreferredStack = useLearningStore((s) => s.setPreferredStack);
  const prefersReduced = useReducedMotion();

  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [simulateCodeEdit, setSimulateCodeEdit] = useState(false);

  const preset = BUILD_PRESETS[preferredStack];
  const steps = preset.steps;
  const currentStep = steps[stepIdx] ?? steps[0];

  useEffect(() => {
    setStepIdx(0);
    setIsPlaying(false);
  }, [preferredStack]);

  useEffect(() => {
    if (!isPlaying) return;
    const t = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= steps.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2200);
    return () => window.clearInterval(t);
  }, [isPlaying, steps.length]);

  const committedLayers = steps.slice(0, stepIdx + 1).filter((s) => s.createsLayer);

  const stageActive = {
    context: currentStep.stage === 'context',
    parse: currentStep.stage === 'parse' || currentStep.stage === 'base',
    cache: currentStep.stage === 'deps' || currentStep.stage === 'source',
    export: currentStep.stage === 'export',
  };

  return (
    <div className="space-y-8">
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface p-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Stack
          </span>
          <div className="inline-flex rounded-full bg-background/85 p-1" role="group" aria-label="Build visualizer stack">
            {STACK_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreferredStack(opt.id)}
                className={cn(
                  'min-h-[34px] rounded-full px-3.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer',
                  preferredStack === opt.id
                    ? 'bg-brand text-brand-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSimulateCodeEdit((v) => !v);
              setStepIdx(steps.length - 1);
              setIsPlaying(false);
            }}
            className={cn(
              'min-h-[36px] rounded-full px-4 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer',
              simulateCodeEdit
                ? 'bg-ch-05-subtle text-ch-05 ring-1 ring-ch-05/40'
                : 'bg-background/85 text-foreground hover:bg-accent'
            )}
          >
            {simulateCodeEdit ? 'Mode: Rebuild After Code Edit' : 'Simulate Code-Only Rebuild'}
          </button>
        </div>
      </div>

      {/* Animated Center Pipeline Illustration */}
      <div className="rounded-3xl bg-surface/65 p-5 sm:p-7">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            How <code className="font-mono text-brand">docker build -t {preset.imageTag} .</code> executes
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            Step {stepIdx + 1} of {steps.length}
          </span>
        </div>

        <svg viewBox="0 0 960 140" className="h-auto w-full select-none" role="img" aria-label="Docker build animated pipeline">
          <SvgArrowDefs />
          <Layer
            x={16}
            y={30}
            width={200}
            height={78}
            label="1. Build Context"
            sublabel=".dockerignore filter"
            fill="var(--ch-01-subtle)"
            stroke="var(--ch-01)"
            accent="var(--ch-01)"
            icon="package"
            active={stageActive.context}
            onClick={() => setStepIdx(0)}
          />
          <Arrow x1={216} y1={69} x2={264} y2={69} label="gRPC" active={stepIdx >= 1} animatePacket={isPlaying || stageActive.parse} />

          <Layer
            x={268}
            y={30}
            width={204}
            height={78}
            label="2. BuildKit DAG"
            sublabel="Parses Dockerfile"
            fill="var(--ch-02-subtle)"
            stroke="var(--ch-02)"
            accent="var(--ch-02)"
            icon="cpu"
            active={stageActive.parse}
            onClick={() => setStepIdx(1)}
          />
          <Arrow x1={472} y1={69} x2={520} y2={69} label="hash" active={stepIdx >= 3} animatePacket={isPlaying || stageActive.cache} />

          <Layer
            x={524}
            y={30}
            width={204}
            height={78}
            label="3. Layer Cache"
            sublabel="HIT or execute RUN"
            fill="var(--ch-03-subtle)"
            stroke="var(--ch-03)"
            accent="var(--ch-03)"
            icon="layers"
            active={stageActive.cache}
            onClick={() => setStepIdx(4)}
          />
          <Arrow x1={728} y1={69} x2={774} y2={69} label="commit" active={stepIdx === steps.length - 1} animatePacket={isPlaying || stageActive.export} />

          <Layer
            x={778}
            y={30}
            width={166}
            height={78}
            label="4. OCI Image"
            sublabel={preset.totalSize}
            fill="var(--success-subtle)"
            stroke="var(--success)"
            accent="var(--success)"
            icon="registry"
            active={stageActive.export}
            onClick={() => setStepIdx(steps.length - 1)}
          />
        </svg>

        {/* Playback Controls + Step Caption */}
        <div className="mt-4 flex flex-col items-center gap-3 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-brand-foreground transition-opacity hover:opacity-90 cursor-pointer"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((s) => Math.max(0, s - 1));
              }}
              aria-label="Previous step"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-background px-3.5 py-1.5 text-xs font-medium text-foreground disabled:opacity-40 hover:bg-accent cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-1.5" role="tablist" aria-label="Build steps">
              {steps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === stepIdx}
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIdx(idx);
                  }}
                  className={cn(
                    'h-8 w-8 rounded-full font-mono text-xs font-semibold transition-all cursor-pointer',
                    idx === stepIdx
                      ? 'bg-brand text-brand-foreground scale-105'
                      : idx < stepIdx
                      ? 'bg-brand-subtle text-brand'
                      : 'bg-background text-muted-foreground hover:text-foreground'
                  )}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={stepIdx === steps.length - 1}
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((s) => Math.min(steps.length - 1, s + 1));
              }}
              aria-label="Next step"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-background px-3.5 py-1.5 text-xs font-medium text-foreground disabled:opacity-40 hover:bg-accent cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx(0);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-background px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-prose" aria-live="polite">
            <span className="font-mono text-xs font-semibold text-brand mr-2">
              [{currentStep.instruction}]
            </span>
            {currentStep.caption}
          </p>
        </div>
      </div>

      {/* Main Workspace Grid: Left Dockerfile + Context / Right Layer Stack + File Tree */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive Dockerfile & .dockerignore */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl bg-code-bg p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                Dockerfile ({preset.label})
              </span>
              <span className="font-mono text-xs text-muted-foreground">Click any line</span>
            </div>

            <div className="space-y-1 font-mono text-xs sm:text-sm">
              {steps
                .filter((s) => s.lineNumber > 0)
                .map((s) => {
                  const globalIdx = steps.findIndex((item) => item.id === s.id);
                  const isActive = globalIdx === stepIdx;
                  const isCacheHit = simulateCodeEdit
                    ? s.rebuildAfterCodeEdit === 'HIT'
                    : s.freshStatus === 'CACHED';

                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setStepIdx(globalIdx);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer',
                        isActive
                          ? 'bg-brand-subtle text-foreground font-semibold'
                          : globalIdx < stepIdx
                          ? 'bg-surface/65 text-prose hover:bg-accent'
                          : 'text-muted-foreground hover:bg-surface/60 hover:text-foreground'
                      )}
                    >
                      <span className="truncate">
                        <span className="mr-2.5 text-xs opacity-60">{s.lineNumber}</span>
                        {s.instruction}
                      </span>
                      {globalIdx <= stepIdx && (
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2 py-0.5 font-mono text-xs font-semibold',
                            isCacheHit
                              ? 'bg-success-subtle text-success'
                              : 'bg-warning-subtle text-warning'
                          )}
                        >
                          {simulateCodeEdit
                            ? s.rebuildAfterCodeEdit === 'HIT'
                              ? 'CACHE HIT'
                              : 'CACHE MISS'
                            : s.freshStatus}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="rounded-2xl bg-surface p-5 space-y-3">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
              Build Context Filter (.dockerignore)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="font-mono text-xs font-semibold text-success">Included</div>
                {preset.contextKept.map((f) => (
                  <div key={f} className="rounded-lg bg-background/80 px-2.5 py-1.5 font-mono text-xs text-foreground">
                    + {f}
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                <div className="font-mono text-xs font-semibold text-danger">Filtered Out</div>
                {preset.contextIgnored.map((f) => (
                  <div key={f} className="rounded-lg bg-danger-subtle/50 px-2.5 py-1.5 font-mono text-xs text-muted-foreground line-through">
                    {f}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Committed Layer Stack + Live Filesystem Diff Tree */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-2xl bg-surface p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-foreground">
                Stacked Image Layers (Top to Bottom)
              </h3>
              <span className="font-mono text-xs text-muted-foreground">
                {committedLayers.length} committed layer{committedLayers.length === 1 ? '' : 's'}
              </span>
            </div>

            {committedLayers.length === 0 ? (
              <div className="rounded-2xl bg-background/70 p-6 text-center text-sm text-muted-foreground">
                Step 1 streams the filtered build context over gRPC. Advance to Step 2 (
                <code className="font-mono">FROM</code>) to mount the first base layer.
              </div>
            ) : (
              <div className="flex flex-col-reverse gap-2.5">
                {committedLayers.map((layer, idx) => {
                  const isNewest = idx === committedLayers.length - 1;
                  const isHit = simulateCodeEdit
                    ? layer.rebuildAfterCodeEdit === 'HIT'
                    : layer.freshStatus === 'CACHED';

                  return (
                    <motion.div
                      key={layer.id}
                      initial={prefersReduced ? false : { opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={cn(
                        'flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3',
                        isNewest ? 'bg-brand-subtle' : 'bg-surface-elevated'
                      )}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate font-mono text-xs sm:text-sm font-semibold text-foreground">
                            {layer.instruction}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {layer.layerId}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold',
                            isHit
                              ? 'bg-success-subtle text-success'
                              : 'bg-warning-subtle text-warning'
                          )}
                        >
                          {isHit ? 'CACHE HIT' : 'CACHE MISS'}
                        </span>
                        <span className="rounded-full bg-background/85 px-2.5 py-0.5 font-mono text-xs font-semibold text-foreground">
                          {layer.sizeLabel}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live File Tree Explorer */}
          <div className="rounded-2xl bg-surface p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-brand" />
              <h3 className="font-display text-base font-bold text-foreground">
                Files Added by Active Step
              </h3>
            </div>

            {currentStep.addedPaths.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No image filesystem layers written at this step yet. BuildKit is preparing context
                files for the daemon.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {currentStep.addedPaths.map((p) => (
                  <li
                    key={p}
                    className="flex items-center justify-between rounded-xl bg-background/80 px-3.5 py-2 font-mono text-xs text-foreground"
                  >
                    <span>+ {p}</span>
                    <span className="text-brand">{currentStep.layerId}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
