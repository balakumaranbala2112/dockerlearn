import { StepInsideVisual } from './StepInsideVisual';
import type { GuidedProject, ProjectStep } from '@/data/projects';
import {
  getLab01To04StageChanges,
  renderLab01To04Svg,
} from './renderers/renderLabs01To04';
import {
  getLab05To08StageChanges,
  renderLab05To08Svg,
} from './renderers/renderLabs05To08';

interface ProgressiveProjectArchitectureProps {
  project: GuidedProject;
  step: ProjectStep;
  stepIndex: number;
}

function getStageChanges(projectId: string, stepIndex: number, step: ProjectStep) {
  return (
    getLab01To04StageChanges(projectId, stepIndex) ??
    getLab05To08StageChanges(projectId, stepIndex) ?? {
      before: stepIndex === 0 ? 'Clean Docker host (before Stage 1)' : `Architecture after Stage ${stepIndex}`,
      after: `Stage ${stepIndex + 1}: ${step.whatsHappeningInside.highlightLabel ?? step.title}`,
      highlight: step.whatsHappeningInside.highlightLabel ?? `Stage ${stepIndex + 1}`,
    }
  );
}

function renderProgressiveSvg(project: GuidedProject, stepIndex: number) {
  if (['lab-01', 'lab-02', 'lab-03', 'lab-04'].includes(project.id)) {
    return renderLab01To04Svg(project.id, stepIndex);
  }
  return renderLab05To08Svg(project.id, stepIndex);
}

export function ProgressiveProjectArchitecture({
  project,
  step,
  stepIndex,
}: ProgressiveProjectArchitectureProps) {
  const delta = getStageChanges(project.id, stepIndex, step);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-surface/65 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
              Progressive 2D Architecture
            </span>
            <h3 className="font-display text-base font-bold text-foreground">
              Stage {stepIndex + 1} State Evolution
            </h3>
          </div>
          <span className="rounded-full bg-background px-3 py-1 font-mono text-[12.5px] font-medium text-muted-foreground">
            {delta.highlight}
          </span>
        </div>

        {/* Before / After Delta Strip */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-[13px]">
          <div className="rounded-xl bg-background/80 p-3">
            <div className="font-mono text-[12.5px] font-semibold text-muted-foreground">Before</div>
            <div className="mt-0.5 text-prose">{delta.before}</div>
          </div>
          <div className="rounded-xl bg-brand-subtle/45 p-3">
            <div className="font-mono text-[12.5px] font-semibold text-brand">After Stage {stepIndex + 1}</div>
            <div className="mt-0.5 text-foreground font-medium">{delta.after}</div>
          </div>
        </div>

        {/* Evolving 2D SVG */}
        <div className="rounded-xl bg-background p-2 sm:p-3">
          {renderProgressiveSvg(project, stepIndex)}
        </div>

        {project.id === 'lab-04' && (
          <p className="rounded-xl bg-background/85 px-3.5 py-2.5 text-[13px] leading-relaxed text-muted-foreground">
            <strong className="font-semibold text-foreground">Linux vs Desktop Note: </strong>
            The eth0 -&gt; veth -&gt; bridge -&gt; iptables DNAT/MASQUERADE diagram depicts a native
            Linux Docker Engine host. Docker Desktop (macOS/Windows) and WSL2 add a lightweight VM
            forwarding layer between your laptop OS and the Linux kernel bridge.
          </p>
        )}
      </div>

      {/* Existing visual insight card (file tree or step mechanics) */}
      <StepInsideVisual visual={step.whatsHappeningInside} />
    </div>
  );
}
