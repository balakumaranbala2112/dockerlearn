import { useEffect, useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Pause,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { BUILD_PRESETS } from './presets';
import { BuildSceneCanvas } from './BuildSceneCanvas';
import { useLearningStore, type PreferredStack } from '@/stores/useLearningStore';
import { cn } from '@/lib/utils';

const STACK_OPTIONS: { id: PreferredStack; label: string }[] = [
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
  { id: 'go', label: 'Go' },
];

export function BuildVisualizer() {
  const preferredStack = useLearningStore((s) => s.preferredStack);
  const setPreferredStack = useLearningStore((s) => s.setPreferredStack);

  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [simulateCodeEdit, setSimulateCodeEdit] = useState(false);
  const [noCache, setNoCache] = useState(false);
  const [terminalInput, setTerminalInput] = useState('');
  const [whatHappened, setWhatHappened] = useState<string | null>(null);

  const preset = BUILD_PRESETS[preferredStack];
  const steps = preset.steps;
  const currentStep = steps[stepIdx] ?? steps[0];

  useEffect(() => {
    setStepIdx(0);
    setIsPlaying(false);
    setWhatHappened(null);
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
    }, 2400);
    return () => window.clearInterval(t);
  }, [isPlaying, steps.length]);

  const activeHeadline = whatHappened ?? currentStep.caption;

  const handleCommandSubmit = (e: FormEvent) => {
    e.preventDefault();
    const raw = terminalInput.trim();
    if (!raw) return;
    const lower = raw.toLowerCase();

    if (lower.includes('--no-cache')) {
      setNoCache(true);
      setSimulateCodeEdit(false);
      setStepIdx(0);
      setIsPlaying(true);
      setWhatHappened('Rebuilding with --no-cache: every cached layer is bypassed and re-executed.');
    } else if (lower.startsWith('docker build')) {
      setNoCache(false);
      setStepIdx(0);
      setIsPlaying(true);
      setWhatHappened(`Started "${raw}": streaming filtered context and replaying cached image layers.`);
    } else if (lower.includes('edit') || lower.includes('code')) {
      setSimulateCodeEdit(true);
      setNoCache(false);
      setStepIdx(steps.length - 1);
      setIsPlaying(false);
      setWhatHappened('Simulated source file change: FROM and package layers stay CACHE HIT, only COPY source onward rebuilds.');
    } else if (lower === 'next' || lower === 'step') {
      setIsPlaying(false);
      const next = Math.min(steps.length - 1, stepIdx + 1);
      setStepIdx(next);
      setWhatHappened(steps[next].caption);
    } else if (lower === 'back' || lower === 'prev') {
      setIsPlaying(false);
      const prev = Math.max(0, stepIdx - 1);
      setStepIdx(prev);
      setWhatHappened(steps[prev].caption);
    } else if (lower === 'reset' || lower === 'clear') {
      setIsPlaying(false);
      setNoCache(false);
      setSimulateCodeEdit(false);
      setStepIdx(0);
      setWhatHappened('Reset build scene to Step 1 (filtered build context).');
    } else {
      setWhatHappened(`Try "docker build -t ${preset.imageTag} .", "docker build --no-cache .", "edit src", "next", or "reset".`);
    }

    setTerminalInput('');
  };

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Stack
          </span>
          <div className="inline-flex rounded-full bg-surface p-1" role="group" aria-label="Build visualizer stack">
            {STACK_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreferredStack(opt.id)}
                className={cn(
                  'min-h-[36px] rounded-full px-3.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer',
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
              const next = !simulateCodeEdit;
              setSimulateCodeEdit(next);
              setNoCache(false);
              setStepIdx(steps.length - 1);
              setIsPlaying(false);
              setWhatHappened(
                next
                  ? 'Simulated code edit: dependency layer stayed CACHE HIT while final COPY rebuilt.'
                  : 'Returned to initial fresh build view.'
              );
            }}
            className={cn(
              'min-h-[36px] rounded-full px-4 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer',
              simulateCodeEdit
                ? 'bg-ch-05-subtle text-ch-05'
                : 'bg-surface text-foreground hover:bg-accent'
            )}
          >
            {simulateCodeEdit ? 'Mode: Rebuild After Code Edit' : 'Simulate Code-Only Rebuild'}
          </button>

          {noCache && (
            <button
              type="button"
              onClick={() => {
                setNoCache(false);
                setWhatHappened('Re-enabled layer cache lookups.');
              }}
              className="min-h-[36px] rounded-full bg-warning-subtle px-3.5 py-1.5 font-mono text-xs font-semibold text-warning cursor-pointer"
            >
              --no-cache active (clear)
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace: Left Dockerfile Panel / Right RoughJS Build Scene Canvas */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Preserved Interactive Dockerfile Panel + File Diff Summary */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl bg-code-bg p-4 sm:p-5">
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
                  const isCacheHit = noCache
                    ? false
                    : simulateCodeEdit
                      ? s.rebuildAfterCodeEdit === 'HIT'
                      : s.freshStatus === 'CACHED';

                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setWhatHappened(null);
                        setStepIdx(globalIdx);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer',
                        isActive
                          ? 'bg-brand-subtle text-foreground font-semibold'
                          : globalIdx < stepIdx
                            ? 'text-prose hover:bg-surface/65'
                            : 'text-muted-foreground hover:bg-surface/60 hover:text-foreground'
                      )}
                    >
                      <span className="truncate">
                        <span className="mr-2 text-xs opacity-60">{s.lineNumber}</span>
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
                          {isCacheHit ? 'HIT' : 'MISS'}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Active Step Added Files */}
          <div className="rounded-xl bg-surface/60 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-brand" aria-hidden="true" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                  Step File Diff
                </span>
              </div>
              <span className="font-mono text-xs text-muted-foreground">{currentStep.sizeLabel}</span>
            </div>

            {currentStep.addedPaths.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Build context filtered by .dockerignore before any image layer is committed.
              </p>
            ) : (
              <ul className="space-y-1 font-mono text-xs text-foreground">
                {currentStep.addedPaths.map((p) => (
                  <li key={p} className="truncate text-prose">
                    + {p}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right: RoughJS Excalidraw-Style Build Scene Canvas */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-foreground">
              Build scene: <code className="font-mono text-brand">docker build -t {preset.imageTag} .</code>
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              Step {stepIdx + 1} of {steps.length}
            </span>
          </div>

          <BuildSceneCanvas
            preset={preset}
            stepIdx={stepIdx}
            simulateCodeEdit={simulateCodeEdit}
            noCache={noCache}
            isPlaying={isPlaying}
            onSelectStep={(idx) => {
              setIsPlaying(false);
              setWhatHappened(null);
              setStepIdx(idx);
            }}
          />

          {/* Step Playback Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setWhatHappened(null);
                setIsPlaying((p) => !p);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-brand-foreground transition-opacity hover:opacity-90 cursor-pointer"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => {
                setIsPlaying(false);
                setWhatHappened(null);
                setStepIdx((s) => Math.max(0, s - 1));
              }}
              aria-label="Previous step"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground disabled:opacity-40 hover:bg-accent cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Build steps">
              {steps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === stepIdx}
                  onClick={() => {
                    setIsPlaying(false);
                    setWhatHappened(null);
                    setStepIdx(idx);
                  }}
                  className={cn(
                    'h-8 w-8 rounded-full font-mono text-xs font-semibold transition-all cursor-pointer',
                    idx === stepIdx
                      ? 'bg-brand text-brand-foreground scale-105'
                      : idx < stepIdx
                        ? 'bg-brand-subtle text-brand'
                        : 'bg-surface text-muted-foreground hover:text-foreground'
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
                setWhatHappened(null);
                setStepIdx((s) => Math.min(steps.length - 1, s + 1));
              }}
              aria-label="Next step"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground disabled:opacity-40 hover:bg-accent cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setNoCache(false);
                setSimulateCodeEdit(false);
                setStepIdx(0);
                setWhatHappened('Reset build scene to Step 1.');
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* One-line "What just happened" narration */}
          <p className="text-center text-sm leading-relaxed text-prose" aria-live="polite">
            <span className="mr-2 font-mono text-xs font-semibold uppercase tracking-wider text-brand">
              What just happened:
            </span>
            {activeHeadline}
          </p>

          {/* Compact Build Terminal Input */}
          <form onSubmit={handleCommandSubmit} className="flex flex-wrap items-center gap-2 rounded-xl bg-code-bg px-3.5 py-2">
            <Terminal className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <label htmlFor="build-sim-cmd" className="sr-only">
              Run build visualizer command
            </label>
            <input
              id="build-sim-cmd"
              type="text"
              value={terminalInput}
              onChange={(e) => setTerminalInput(e.target.value)}
              placeholder={`Try: docker build -t ${preset.imageTag} . | docker build --no-cache . | edit src`}
              className="min-w-0 flex-1 bg-transparent font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[36px] shrink-0 rounded-lg bg-brand px-3.5 py-1 font-mono text-xs font-semibold text-brand-foreground hover:opacity-90 cursor-pointer"
            >
              Run
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
