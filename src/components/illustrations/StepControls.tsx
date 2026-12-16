import { Pause, Play, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StepItem {
  title: string;
  description: string;
}

interface StepControlsProps {
  steps: StepItem[];
  currentStep: number;
  onSelectStep: (idx: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
}

export function StepControls({
  steps,
  currentStep,
  onSelectStep,
  isPlaying,
  onTogglePlay,
  onReset,
}: StepControlsProps) {
  if (steps.length === 0) return null;
  const active = steps[currentStep] ?? steps[0];

  return (
    <div className="mt-4 flex flex-col items-center gap-3 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause walkthrough' : 'Play walkthrough'}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent cursor-pointer"
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5 text-brand" /> : <Play className="h-3.5 w-3.5 text-brand" />}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        <div role="tablist" aria-label="Diagram steps" className="flex flex-wrap items-center justify-center gap-1.5">
          {steps.map((step, idx) => {
            const isSelected = idx === currentStep;
            return (
              <button
                key={`${step.title}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Step ${idx + 1}: ${step.title}`}
                onClick={() => onSelectStep(idx)}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-full font-mono text-xs font-semibold transition-all cursor-pointer',
                  isSelected
                    ? 'bg-brand text-brand-foreground scale-105'
                    : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground'
                )}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onReset}
          aria-label="Reset diagram"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <p className="max-w-2xl text-sm leading-relaxed text-prose" aria-live="polite">
        <span className="font-semibold text-foreground">{active.title}:</span>{' '}
        {active.description}
      </p>
    </div>
  );
}
