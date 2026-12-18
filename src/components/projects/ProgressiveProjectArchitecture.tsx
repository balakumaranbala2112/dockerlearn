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
    <div className="space-y-5">
      <div className="rounded-3xl bg-surface/65 p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
              Progressive 2D Architecture
            </span>
            <h3 className="font-display text-lg font-bold text-foreground sm:text-xl">
              Stage {stepIndex + 1} State Evolution
            </h3>
          </div>
          <span className="rounded-full bg-background px-3.5 py-1 font-mono text-[13px] font-medium text-muted-foreground">
            {delta.highlight}
          </span>
        </div>

        {/* Evolving Full-Width 2D SVG */}
        <div className="mx-auto w-full rounded-2xl bg-background p-3 sm:p-5">
          {renderProgressiveSvg(project, stepIndex)}
        </div>

        {/* Before / After Architectural Delta Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
          <div className="rounded-xl bg-background/85 p-3.5">
            <div className="font-mono text-[12.5px] font-semibold text-muted-foreground">Before</div>
            <div className="mt-1 text-prose">{delta.before}</div>
          </div>
          <div className="rounded-xl bg-brand-subtle/45 p-3.5">
            <div className="font-mono text-[12.5px] font-semibold text-brand">After Stage {stepIndex + 1}</div>
            <div className="mt-1 text-foreground font-medium">{delta.after}</div>
          </div>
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
