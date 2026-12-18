import { Fragment, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { CodeBlock, TerminalBlock } from '@/components/documentation';
import {
  FinalProjectArchitectureDiagram,
  ProgressiveProjectArchitecture,
} from '@/components/projects/ProgressiveProjectArchitecture';
import { SimulatedDockerTerminal } from '@/components/tools/SimulatedDockerTerminal';
import {
  GUIDED_PROJECTS,
  getProjectBySlugOrId,
  getProjectUrl,
  type GuidedProject,
} from '@/data/projects';
import {
  createInitialSimState,
  executeSimulatedDockerCommand,
  type SimState,
} from '@/lib/dockerSim/engine';
import {
  getHighestUnlockedStepIndex,
  sanitizeProjectProgress,
  useLearningStore,
} from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';
import { cn } from '@/lib/utils';

function buildSeededStateUpToStep(steps: GuidedProject['steps'], currentIdx: number): SimState {
  let state = createInitialSimState();
  for (let i = 0; i < currentIdx; i += 1) {
    const s = steps[i];
    if (s.language === 'bash' && s.commandOrCode.trim().startsWith('docker')) {
      const normalized = s.commandOrCode.replace(/\$\(pwd\)/g, '/workspace');
      const res = executeSimulatedDockerCommand(state, normalized);
      state = res.nextState;
    }
  }
  return state;
}

export function ProjectDetailPage() {
  const { projectSlug } = useParams<{ projectSlug?: string }>();
  const navigate = useNavigate();
  const project = getProjectBySlugOrId(projectSlug);

  useDocumentTitle(
    project ? `${project.title} | Projects | DockerLearn` : 'Projects | DockerLearn',
    project?.summary ?? 'Step-by-step guided Docker architecture tutorial.',
    project
      ? {
          canonicalPath: getProjectUrl(project),
          jsonLd: buildPageResourceJsonLd({
            name: project.title,
            description: project.summary,
            path: getProjectUrl(project),
            resourceType: 'Interactive Tutorial',
          }),
        }
      : undefined,
  );

  const [checkpointPick, setCheckpointPick] = useState<Record<string, number>>({});
  const [showSandbox, setShowSandbox] = useState(false);
  const [projectSimStates, setProjectSimStates] = useState<Record<string, SimState>>({});

  const {
    completedLabIds,
    projectStepProgress,
    setProjectCurrentStep,
    markProjectStepComplete,
    resetProjectProgress,
  } = useLearningStore();

  useEffect(() => {
    setShowSandbox(false);
  }, [project?.id]);

  // Redirect legacy numeric IDs (e.g. /projects/lab-04 -> /projects/node-mongodb)
  useEffect(() => {
    if (project && projectSlug !== project.slug) {
      navigate(getProjectUrl(project), { replace: true });
    }
  }, [project, projectSlug, navigate]);

  const totalSteps = project ? project.steps.length : 1;
  const savedProgress = sanitizeProjectProgress(
    project ? projectStepProgress[project.id] : undefined,
    totalSteps,
  );

  // Clean up any stale saved step indices on load without resetting valid progress
  useEffect(() => {
    if (!project) return;
    const raw = projectStepProgress[project.id];
    if (
      raw &&
      (raw.currentStep !== savedProgress.currentStep ||
        raw.completedSteps.length !== savedProgress.completedSteps.length)
    ) {
      setProjectCurrentStep(project.id, savedProgress.currentStep, totalSteps);
    }
  }, [
    project,
    projectStepProgress,
    savedProgress.currentStep,
    savedProgress.completedSteps.length,
    setProjectCurrentStep,
    totalSteps,
  ]);

  if (!project) {
    return <Navigate to="/projects" replace />;
  }

  const highestUnlockedIdx = getHighestUnlockedStepIndex(savedProgress.completedSteps, totalSteps);
  const safeStepIdx = Math.min(
    Math.max(0, savedProgress.currentStep),
    highestUnlockedIdx,
    totalSteps - 1,
  );
  const step = project.steps[safeStepIdx];
  const completedCount = savedProgress.completedSteps.length;
  const pct = Math.round((completedCount / totalSteps) * 100);
  const isProjectDone = completedLabIds.includes(project.id) || completedCount >= totalSteps;

  const currentProjectIdx = GUIDED_PROJECTS.findIndex((p) => p.id === project.id);
  const nextRecommendedProject =
    currentProjectIdx >= 0 && currentProjectIdx < GUIDED_PROJECTS.length - 1
      ? GUIDED_PROJECTS[currentProjectIdx + 1]
      : null;

  const checkpointKey = `${project.id}:${step.id}`;
  const pickedAnswer = checkpointPick[checkpointKey];
  const isStepDone = savedProgress.completedSteps.includes(safeStepIdx);

  const handleSelectStep = (idx: number) => {
    if (idx < 0 || idx > highestUnlockedIdx) return;
    setProjectCurrentStep(project.id, idx, totalSteps);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePreviousStep = () => {
    if (safeStepIdx <= 0) return;
    setProjectCurrentStep(project.id, safeStepIdx - 1, totalSteps);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdvanceStep = () => {
    markProjectStepComplete(project.id, safeStepIdx, totalSteps, { advance: true });
    if (safeStepIdx + 1 < totalSteps) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const doneEl = document.getElementById('project-completion-summary');
      if (doneEl) {
        doneEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleCheckpointSelect = (optIdx: number) => {
    if (!step.checkpoint) return;
    setCheckpointPick((prev) => ({ ...prev, [checkpointKey]: optIdx }));
    if (optIdx === step.checkpoint.correctIndex && !isStepDone) {
      markProjectStepComplete(project.id, safeStepIdx, totalSteps, { advance: false });
    }
  };

  const handleResetCurrentProject = () => {
    resetProjectProgress(project.id);
    setCheckpointPick((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        if (key.startsWith(`${project.id}:`)) {
          delete next[key];
        }
      }
      return next;
    });
    setProjectSimStates((prev) => {
      const next = { ...prev };
      delete next[project.id];
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const troubleshootingItems = project.steps
    .filter((st) => Boolean(st.commonError))
    .map((st) => ({
      stepTitle: st.title,
      symptom: st.commonError!.symptom,
      fix: st.commonError!.fix,
    }));

  return (
    <PageContainer className="py-8 sm:py-12">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Top Navigation & Project Meta Header */}
        <header className="space-y-5">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
            <Link to="/projects" className="font-medium hover:text-foreground transition-colors">
              Projects
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
            <span className="font-semibold text-foreground">
              {project.number}. {project.title}
            </span>
          </nav>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
                <span className="rounded-full bg-surface px-3 py-0.5 font-mono text-[12.5px] font-semibold text-brand">
                  {project.level}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  ~{project.estimatedMinutes} min
                </span>
                <span className="font-mono font-semibold text-brand">
                  {completedCount}/{totalSteps} steps ({pct}%)
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {project.title}
              </h1>
              <p className="text-base leading-relaxed text-prose">{project.summary}</p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Link
                to={project.relatedDoc}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-surface px-3 py-1.5 text-[13px] font-semibold text-foreground hover:text-brand transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <span>Related Lesson</span>
              </Link>
              <button
                type="button"
                onClick={handleResetCurrentProject}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-surface px-3 py-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-300',
                  isProjectDone ? 'bg-success' : 'bg-brand',
                )}
                style={{ width: `${pct}%` }}
              />
            </div>

            {/* Compact Step Progression Indicator */}
            <nav
              aria-label="Steps in current project"
              className="flex items-center gap-1.5 overflow-x-auto pb-1 docs-scrollbar"
            >
              {project.steps.map((st, idx) => {
                const done = savedProgress.completedSteps.includes(idx);
                const current = idx === safeStepIdx;
                const unlocked = idx <= highestUnlockedIdx;
                const labelNum = String(idx + 1).padStart(2, '0');

                return (
                  <Fragment key={st.id}>
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => handleSelectStep(idx)}
                      title={
                        unlocked
                          ? `Step ${labelNum}: ${st.title}`
                          : `Complete Step ${String(highestUnlockedIdx + 1).padStart(2, '0')} first`
                      }
                      aria-current={current ? 'step' : undefined}
                      aria-label={`Step ${labelNum}: ${st.title}${!unlocked ? ' (locked)' : done ? ' (completed)' : ''}`}
                      className={cn(
                        'inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1 font-mono text-[13px] transition-colors',
                        current
                          ? 'bg-brand font-bold text-brand-foreground cursor-pointer'
                          : done
                            ? 'bg-surface font-semibold text-foreground hover:bg-surface-elevated cursor-pointer'
                            : unlocked
                              ? 'bg-surface font-semibold text-foreground ring-1 ring-brand/40 cursor-pointer'
                              : 'bg-surface/45 text-muted-foreground/65 cursor-not-allowed opacity-70',
                      )}
                    >
                      {done && !current ? (
                        <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                      ) : !unlocked ? (
                        <Lock className="h-3 w-3 opacity-70" aria-hidden="true" />
                      ) : null}
                      <span>{labelNum}</span>
                    </button>
                    {idx < project.steps.length - 1 && (
                      <ArrowRight
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          idx < highestUnlockedIdx ? 'text-brand/70' : 'text-muted-foreground/35',
                        )}
                        aria-hidden="true"
                      />
                    )}
                  </Fragment>
                );
              })}
            </nav>
          </div>
        </header>

        {/* Focused One-Step Tutorial Flow */}
        <article className="mx-auto max-w-3xl space-y-7 pt-2">
          {/* 1. Step Heading */}
          <section aria-label="Step objective" className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-brand-subtle px-3 py-0.5 font-mono text-[13px] font-semibold text-brand">
                Step {safeStepIdx + 1} of {totalSteps}
              </span>
              {isStepDone && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-0.5 text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Completed
                </span>
              )}
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {step.title}
            </h2>

            {/* 2. What you will do */}
            <div className="rounded-2xl bg-surface/65 p-4">
              <p className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
                What you will do
              </p>
              <p className="mt-1 text-[16px] leading-relaxed text-foreground">{step.goal}</p>
            </div>
          </section>

          {/* 3 & 4. Command / Configuration + Expected Output */}
          <section aria-label="Step command" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
                {step.language === 'bash' ? 'Command' : 'Configuration file'}
              </h3>
              <button
                type="button"
                onClick={() => setShowSandbox((s) => !s)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-surface px-3 py-1 text-[13px] font-semibold text-foreground hover:text-brand transition-colors cursor-pointer"
              >
                <Terminal className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <span>{showSandbox ? 'Hide browser simulator' : 'Simulate in browser'}</span>
              </button>
            </div>

            {step.language === 'bash' ? (
              <TerminalBlock
                command={step.commandOrCode}
                output={step.expectedOutput}
                title={`Step ${safeStepIdx + 1} Terminal`}
              />
            ) : (
              <>
                <CodeBlock
                  code={step.commandOrCode}
                  language={step.language}
                  filename={step.filename ?? `Step ${safeStepIdx + 1}`}
                />
                <div className="space-y-1.5 pt-1">
                  <p className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Expected output
                  </p>
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3.5 font-mono text-[13px] leading-relaxed text-zinc-200 dark:bg-zinc-900">
                    {step.expectedOutput}
                  </pre>
                </div>
              </>
            )}

            {showSandbox && (
              <div className="pt-1">
                <SimulatedDockerTerminal
                  key={`${project.id}-${safeStepIdx}`}
                  state={
                    projectSimStates[project.id] ??
                    buildSeededStateUpToStep(project.steps, safeStepIdx)
                  }
                  onStateChange={(next) =>
                    setProjectSimStates((prev) => ({ ...prev, [project.id]: next }))
                  }
                  quickCommands={
                    step.language === 'bash' ? [step.commandOrCode] : ['docker ps', 'docker images']
                  }
                  showTopology={false}
                  initialBanner={`Browser Simulator (not live Docker execution). Seeded up to Step ${safeStepIdx + 1}.`}
                />
              </div>
            )}
          </section>

          {/* 5. Single Focused Step-Specific Diagram */}
          <section aria-label="Step diagram">
            <ProgressiveProjectArchitecture
              project={project}
              step={step}
              stepIndex={safeStepIdx}
            />
          </section>

          {/* 6. What is happening? */}
          <section aria-label="Step explanation" className="space-y-3">
            <h3 className="font-display text-lg font-bold text-foreground">
              What is happening?
            </h3>
            <p className="text-[16px] leading-[1.7] text-prose">{step.whatThisDoes}</p>
            {project.id === 'lab-04' && safeStepIdx >= 3 && (
              <p className="rounded-xl bg-surface/65 px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
                <strong className="font-semibold text-foreground">Host Note: </strong>
                <code>eth0 -&gt; veth -&gt; Linux bridge -&gt; iptables</code> paths depict a Linux
                Docker Engine host. Docker Desktop on macOS or Windows runs a slim Linux VM behind
                the scenes to host that bridge.
              </p>
            )}
          </section>

          {/* 7. Verify your work (when defined) + Optional Common Mistake + Checkpoint */}
          {step.verifyCommand && (
            <section aria-label="Verify your work" className="space-y-2.5">
              <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                Verify your work
              </h3>
              <TerminalBlock
                command={step.verifyCommand}
                output={step.verifyOutput ?? '(Verified cleanly)'}
                title="Verification check"
              />
            </section>
          )}

          {step.commonError && (
            <div className="space-y-1.5 rounded-2xl bg-amber-500/12 p-4 sm:p-5">
              <div className="flex items-center gap-2 font-mono text-[12.5px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Common mistake</span>
              </div>
              <p className="text-sm font-semibold text-foreground">{step.commonError.symptom}</p>
              <p className="text-sm leading-relaxed text-prose">{step.commonError.fix}</p>
            </div>
          )}

          {step.checkpoint && (
            <div className="space-y-3 rounded-2xl bg-surface/70 p-5">
              <p className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
                Quick Check
              </p>
              <p className="text-base font-semibold text-foreground">{step.checkpoint.question}</p>
              <div className="space-y-2">
                {step.checkpoint.options.map((opt, optIdx) => {
                  const isSelected = pickedAnswer === optIdx;
                  const isRight = optIdx === step.checkpoint!.correctIndex;
                  let pillStyle = 'bg-background text-foreground hover:bg-background/80';
                  if (pickedAnswer !== undefined) {
                    if (isSelected && isRight) {
                      pillStyle = 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-semibold';
                    } else if (isSelected && !isRight) {
                      pillStyle = 'bg-rose-500/20 text-rose-800 dark:text-rose-200';
                    } else if (isRight) {
                      pillStyle = 'bg-emerald-500/12 text-foreground';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleCheckpointSelect(optIdx)}
                      className={cn(
                        'flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-4 py-2 text-left text-sm transition-colors cursor-pointer',
                        pillStyle,
                      )}
                    >
                      <span className="font-mono text-[13px] font-bold opacity-75">
                        {String.fromCharCode(65 + optIdx)}.
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
              {pickedAnswer !== undefined && (
                <p
                  className={cn(
                    'rounded-xl p-3 text-sm leading-relaxed',
                    pickedAnswer === step.checkpoint.correctIndex
                      ? 'bg-emerald-500/12 text-foreground'
                      : 'bg-rose-500/12 text-foreground',
                  )}
                >
                  <strong>
                    {pickedAnswer === step.checkpoint.correctIndex ? 'Correct: ' : 'Not quite: '}
                  </strong>
                  {step.checkpoint.explanation}
                </p>
              )}
            </div>
          )}

          {/* 8. Next Action Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={safeStepIdx === 0}
              onClick={handlePreviousStep}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-surface px-5 py-2.5 text-sm font-medium text-foreground disabled:opacity-40 hover:bg-muted transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous Step</span>
            </button>

            <button
              type="button"
              onClick={handleAdvanceStep}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span>
                {safeStepIdx + 1 < totalSteps ? 'Next Step' : 'Complete Project'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </article>

        {/* PART 7: Dedicated Project Completion & Final Architecture Section (ONLY shown when completed) */}
        {isProjectDone && (
          <section
            id="project-completion-summary"
            aria-label="Project completion summary"
            className="mx-auto max-w-4xl space-y-8 rounded-3xl bg-surface/55 p-6 sm:p-8 scroll-mt-24"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[13px] font-bold uppercase tracking-wider text-success">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Project {project.number} Completed
                </span>
                <h2 className="font-display text-2xl font-bold text-foreground">
                  Full Architecture Connected
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSelectStep(0)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-background px-4 py-2 text-[13px] font-semibold text-foreground hover:text-brand transition-colors cursor-pointer"
                >
                  <span>Review from Step 1</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetCurrentProject}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-background px-4 py-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restart Project</span>
                </button>
              </div>
            </div>

            {/* Final Connected Architecture SVG */}
            <FinalProjectArchitectureDiagram project={project} />

            {/* What You Built & Concepts Learned */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2.5 rounded-2xl bg-background p-5">
                <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                  What You Built
                </h3>
                <ul className="space-y-2">
                  {project.learningObjectives.map((obj) => (
                    <li key={obj} className="flex items-start gap-2 text-sm leading-relaxed text-foreground">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {project.finalConcepts && project.finalConcepts.length > 0 && (
                <div className="space-y-2.5 rounded-2xl bg-background p-5">
                  <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                    Key Concepts Learned
                  </h3>
                  <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-prose">
                    {project.finalConcepts.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Complete Command & Config Summary */}
            <div className="space-y-3 rounded-2xl bg-background p-5">
              <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                Command &amp; Config Summary
              </h3>
              <div className="space-y-3">
                {project.steps.map((st, idx) => (
                  <div key={st.id} className="space-y-1">
                    <div className="text-[13px] font-semibold text-foreground">
                      {idx + 1}. {st.title}
                    </div>
                    <pre className="overflow-x-auto rounded-lg bg-code-bg p-2.5 font-mono text-[12.5px] text-prose">
                      {st.commandOrCode}
                    </pre>
                  </div>
                ))}
              </div>
            </div>

            {/* Common Troubleshooting Reference */}
            {troubleshootingItems.length > 0 && (
              <div className="space-y-2.5 rounded-2xl bg-background p-5">
                <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Troubleshooting Reference
                </h3>
                <div className="space-y-2.5">
                  {troubleshootingItems.map((item) => (
                    <div key={item.symptom} className="text-sm">
                      <span className="font-semibold text-foreground">{item.symptom} </span>
                      <span className="text-prose">{item.fix}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Next Recommended Project CTA */}
            {nextRecommendedProject && (
              <div className="flex flex-col gap-3 rounded-2xl bg-brand-subtle/45 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
                    Next Recommended Project
                  </p>
                  <p className="font-display text-lg font-bold text-foreground">
                    Project {nextRecommendedProject.number}: {nextRecommendedProject.title}
                  </p>
                </div>
                <Link
                  to={getProjectUrl(nextRecommendedProject)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground hover:opacity-90 transition-opacity"
                >
                  <span>Start Next Project</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </section>
        )}
      </div>
    </PageContainer>
  );
}
