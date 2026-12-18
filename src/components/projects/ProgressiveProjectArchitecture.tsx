import type { GuidedProject, ProjectStep } from '@/data/projects';
import {
  getLab01To04StageChanges,
  renderFinalLab01To04Svg,
  renderLab01To04Svg,
} from './renderers/renderLabs01To04';
import {
  getLab05To08StageChanges,
  renderFinalLab05To08Svg,
  renderLab05To08Svg,
} from './renderers/renderLabs05To08';

interface ProgressiveProjectArchitectureProps {
  project: GuidedProject;
  step: ProjectStep;
  stepIndex: number;
}

export function ProgressiveProjectArchitecture({
  project,
  step,
  stepIndex,
}: ProgressiveProjectArchitectureProps) {
  const delta =
    getLab01To04StageChanges(project.id, stepIndex) ??
    getLab05To08StageChanges(project.id, stepIndex);

  const svgElement = ['lab-01', 'lab-02', 'lab-03', 'lab-04'].includes(project.id)
    ? renderLab01To04Svg(project.id, stepIndex)
    : renderLab05To08Svg(project.id, stepIndex);

  return (
    <div className="mx-auto max-w-2xl rounded-2xl bg-surface/65 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
          Step {stepIndex + 1} Diagram
        </span>
        {delta?.highlight && (
          <span className="rounded-full bg-background px-2.5 py-0.5 font-mono text-[12.5px] font-medium text-muted-foreground">
            {delta.highlight}
          </span>
        )}
      </div>

      <div className="w-full overflow-hidden rounded-xl bg-background p-2.5 sm:p-3.5">
        {svgElement}
      </div>

      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {step.whatsHappeningInside.caption}
      </p>
    </div>
  );
}

export function FinalProjectArchitectureDiagram({ project }: { project: GuidedProject }) {
  const svgElement = ['lab-01', 'lab-02', 'lab-03', 'lab-04'].includes(project.id)
    ? renderFinalLab01To04Svg(project.id)
    : renderFinalLab05To08Svg(project.id);

  return (
    <div className="rounded-2xl bg-surface/65 p-4 sm:p-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
          Complete Project Architecture
        </span>
        <span className="rounded-full bg-background px-3 py-0.5 font-mono text-[12.5px] font-semibold text-success">
          All {project.steps.length} steps connected
        </span>
      </div>

      <div className="w-full overflow-hidden rounded-xl bg-background p-3 sm:p-5">
        {svgElement}
      </div>
    </div>
  );
}
