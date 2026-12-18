import { Fragment, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  FolderGit2,
  Layers,
  Lock,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { CodeBlock, TerminalBlock } from '@/components/documentation';
import { ProgressiveProjectArchitecture } from '@/components/projects/ProgressiveProjectArchitecture';
import { SimulatedDockerTerminal } from '@/components/tools/SimulatedDockerTerminal';
import { GUIDED_PROJECTS, type GuidedProject } from '@/data/projects';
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

export function ProjectsPage() {
  useDocumentTitle(
    'Guided Docker Projects | DockerLearn',
    'Build real Nginx, Node.js, React, MongoDB, MERN, Docker Compose, multi-stage, and EC2 production architectures step by step.',
    {
      canonicalPath: '/projects',
      jsonLd: buildPageResourceJsonLd({
        name: 'Guided Docker Projects',
        description:
          '8 step-by-step hands-on Docker labs with progressive 2D architecture state diagrams and interactive checkpoints.',
        path: '/projects',
        resourceType: 'Interactive Guided Lab',
      }),
    },
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const paramProj = searchParams.get('project');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    paramProj && GUIDED_PROJECTS.some((p) => p.id === paramProj)
      ? paramProj
      : GUIDED_PROJECTS[0].id,
  );
  const [checkpointPick, setCheckpointPick] = useState<Record<string, number>>({});
  const [showSandbox, setShowSandbox] = useState(false);
  const [projectSimStates, setProjectSimStates] = useState<Record<string, SimState>>({});

  useEffect(() => {
    if (paramProj && GUIDED_PROJECTS.some((p) => p.id === paramProj)) {
      setSelectedProjectId(paramProj);
    }
  }, [paramProj]);

  const {
    completedLabIds,
    projectStepProgress,
    setProjectCurrentStep,
    markProjectStepComplete,
    resetProjectProgress,
  } = useLearningStore();

  const project: GuidedProject =
    GUIDED_PROJECTS.find((p) => p.id === selectedProjectId) ?? GUIDED_PROJECTS[0];

  const totalSteps = project.steps.length;
  const savedProgress = sanitizeProjectProgress(projectStepProgress[project.id], totalSteps);
  const highestUnlockedIdx = getHighestUnlockedStepIndex(savedProgress.completedSteps, totalSteps);
  const safeStepIdx = Math.min(Math.max(0, savedProgress.currentStep), highestUnlockedIdx, totalSteps - 1);
  const step = project.steps[safeStepIdx];
  const completedCount = savedProgress.completedSteps.length;
  const pct = Math.round((completedCount / totalSteps) * 100);
  const isProjectDone = completedLabIds.includes(project.id) || completedCount >= totalSteps;

  const checkpointKey = `${project.id}:${step.id}`;
  const pickedAnswer = checkpointPick[checkpointKey];
  const isStepDone = savedProgress.completedSteps.includes(safeStepIdx);

  // Sync URL & sanitize stale localStorage progress on mount/project switch without overwriting valid progress
  useEffect(() => {
    const raw = projectStepProgress[project.id];
    if (
      raw &&
      (raw.currentStep !== savedProgress.currentStep ||
        raw.completedSteps.length !== savedProgress.completedSteps.length)
    ) {
      setProjectCurrentStep(project.id, savedProgress.currentStep, totalSteps);
    }
  }, [project.id, projectStepProgress, savedProgress.currentStep, savedProgress.completedSteps.length, setProjectCurrentStep, totalSteps]);

  useEffect(() => {
    setShowSandbox(false);
  }, [project.id]);

  const handleSelectProject = (projId: string) => {
    setSelectedProjectId(projId);
    setSearchParams({ project: projId }, { replace: true });
  };

  const handleSelectStep = (idx: number) => {
    if (idx < 0 || idx > highestUnlockedIdx) return;
    setProjectCurrentStep(project.id, idx, totalSteps);
  };

  const handlePreviousStep = () => {
    if (safeStepIdx <= 0) return;
    setProjectCurrentStep(project.id, safeStepIdx - 1, totalSteps);
  };

  const handleCheckpointSelect = (optIdx: number) => {
    if (!step.checkpoint) return;
    setCheckpointPick((prev) => ({ ...prev, [checkpointKey]: optIdx }));
    if (optIdx === step.checkpoint.correctIndex && !isStepDone) {
      // Unlocks next step cleanly without forcing a jump before the learner clicks Next
      markProjectStepComplete(project.id, safeStepIdx, totalSteps, { advance: false });
    }
  };

  const handleStartOrContinue = () => {
    const el = document.getElementById('project-step-workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleAdvanceStep = () => {
    markProjectStepComplete(project.id, safeStepIdx, totalSteps, { advance: true });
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
  };

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-6xl space-y-10">
        {/* Top Editorial Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl space-y-3">
            <p className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
              Guided Hands-On Projects · Progressive 2D Architecture
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              8 projects, watching the architecture evolve step by step
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Follow each stage sequentially. Every Docker command updates the full-width architecture
              diagram first, then breaks down how and why the containers changed underneath.
            </p>
          </div>

          <div className="shrink-0 rounded-2xl bg-surface px-4 py-3 text-sm font-medium text-foreground">
            <span className="font-mono font-bold text-brand">{completedLabIds.length}</span> /{' '}
            {GUIDED_PROJECTS.length} projects finished
          </div>
        </header>

        {/* Project Selector Grid */}
        <section aria-label="Choose a guided project" className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {GUIDED_PROJECTS.map((proj) => {
              const pState = sanitizeProjectProgress(projectStepProgress[proj.id], proj.steps.length);
              const doneSteps = pState.completedSteps.length;
              const finished =
                completedLabIds.includes(proj.id) || doneSteps >= proj.steps.length;
              const selected = proj.id === project.id;

              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => handleSelectProject(proj.id)}
                  className={cn(
                    'flex min-h-[82px] flex-col justify-between rounded-2xl p-4 text-left transition-all cursor-pointer',
                    selected
                      ? 'bg-brand text-brand-foreground shadow-sm'
                      : 'bg-surface/75 text-foreground hover:bg-surface',
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 font-mono text-[13px] font-semibold',
                        selected ? 'text-brand-foreground/90' : 'text-brand',
                      )}
                    >
                      <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Project {proj.number}
                    </span>

                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[12.5px] font-semibold',
                        selected
                          ? 'bg-brand-foreground/20 text-brand-foreground'
                          : finished
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-background text-muted-foreground',
                      )}
                    >
                      {finished && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      {doneSteps}/{proj.steps.length}
                    </span>
                  </div>

                  <span className="mt-1.5 text-sm font-semibold leading-snug">{proj.title}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Continuous Single-Column Project Experience */}
        <article className="space-y-8">
          {/* 1 & 2. Project Title, Description, Progress & Sequential Step Strip */}
          <section
            aria-label="Project overview and step progression"
            className="space-y-5 rounded-3xl bg-surface/75 p-5 sm:p-7"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-background px-3 py-1 font-mono text-[12.5px] font-semibold text-brand">
                    {project.level}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    ~{project.estimatedMinutes} min
                  </span>
                  <span className="font-mono text-[13px] font-semibold text-brand">
                    {completedCount}/{totalSteps} steps completed ({pct}%)
                  </span>
                </div>
                <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                  {project.number}. {project.title}
                </h2>
                <p className="max-w-3xl text-base leading-relaxed text-prose">
                  {project.summary}
                </p>
                {project.prerequisites && project.prerequisites.length > 0 && (
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-foreground">Helpful first: </span>
                    {project.prerequisites.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleStartOrContinue}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-brand px-4 py-2 text-[13.5px] font-semibold text-brand-foreground hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span>
                    {completedCount > 0 && !isProjectDone
                      ? `Continue Step ${safeStepIdx + 1}`
                      : isProjectDone
                        ? 'Review Project'
                        : 'Start Project'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Link
                  to={project.relatedDoc}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-background px-3.5 py-2 text-[13px] font-semibold text-foreground hover:text-brand transition-colors"
                >
                  <BookOpen className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  <span>Related Lesson</span>
                </Link>
                <button
                  type="button"
                  onClick={handleResetCurrentProject}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-background px-3.5 py-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Project</span>
                </button>
              </div>
            </div>

            {project.learningObjectives.length > 0 && (
              <div className="rounded-2xl bg-background/80 p-4 sm:p-5">
                <p className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
                  What You Will Build
                </p>
                <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {project.learningObjectives.map((obj) => (
                    <li
                      key={obj}
                      className="flex items-start gap-2 text-sm leading-relaxed text-foreground"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="h-2 w-full overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            {/* Sequential Step Progression: 01 -> 02 -> 03 ... with Locked Future Steps */}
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
                          : `Complete Step ${String(highestUnlockedIdx + 1).padStart(2, '0')} first to unlock Step ${labelNum}`
                      }
                      aria-current={current ? 'step' : undefined}
                      aria-label={`Step ${labelNum}: ${st.title}${!unlocked ? ' (locked)' : done ? ' (completed)' : ''}`}
                      className={cn(
                        'inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-[13px] transition-colors',
                        current
                          ? 'bg-brand text-brand-foreground font-bold cursor-pointer'
                          : done
                            ? 'bg-background text-foreground font-semibold hover:bg-background/80 cursor-pointer'
                            : unlocked
                              ? 'bg-background text-foreground font-semibold ring-1 ring-brand/35 cursor-pointer'
                              : 'bg-background/45 text-muted-foreground/65 cursor-not-allowed opacity-70',
                      )}
                    >
                      {done && !current ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : !unlocked ? (
                        <Lock className="h-3 w-3 opacity-70" aria-hidden="true" />
                      ) : null}
                      <span>{labelNum}</span>
                    </button>
                    {idx < project.steps.length - 1 && (
                      <ArrowRight
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          idx < highestUnlockedIdx ? 'text-brand/70' : 'text-muted-foreground/40',
                        )}
                        aria-hidden="true"
                      />
                    )}
                  </Fragment>
                );
              })}
            </nav>
          </section>

          {/* 3. Current Step Heading & Objective */}
          <section id="project-step-workspace" aria-label="Current project step" className="scroll-mt-24 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-brand-subtle px-3.5 py-1 font-mono text-[13px] font-semibold text-brand">
                Step {safeStepIdx + 1} of {totalSteps}
              </span>
              {isStepDone && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Completed
                </span>
              )}
            </div>

            <h3 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {step.title}
            </h3>

            <div className="rounded-2xl bg-surface/65 p-4 sm:p-5">
              <p className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
                Step Objective
              </p>
              <p className="mt-1.5 text-base leading-relaxed text-foreground">
                {step.goal}
              </p>
            </div>
          </section>

          {/* 4 & 8. Full-Width Architecture Diagram (Directly Above Explanations) */}
          <section aria-label="Live container architecture" className="w-full">
            <ProgressiveProjectArchitecture
              project={project}
              step={step}
              stepIndex={safeStepIdx}
            />
          </section>

          {/* 5. Current Step Explanation (Below Architecture Diagram) */}
          <section aria-label="Step explanation" className="mx-auto max-w-4xl space-y-6">
            <div className="rounded-2xl bg-surface/60 p-5 sm:p-6 space-y-2">
              <h4 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                What happens behind the scenes
              </h4>
              <p className="text-base leading-relaxed text-foreground">
                {step.whatThisDoes}
              </p>
            </div>

            {/* 6. Docker Command or Configuration */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {step.language === 'bash' ? 'Run this command' : 'Configuration file'}
                </h4>
                <button
                  type="button"
                  onClick={() => setShowSandbox((s) => !s)}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-foreground hover:text-brand transition-colors cursor-pointer"
                >
                  <Terminal className="h-4 w-4 text-brand" aria-hidden="true" />
                  <span>{showSandbox ? 'Hide simulated sandbox' : 'Try in simulated sandbox'}</span>
                </button>
              </div>

              {step.language === 'bash' ? (
                <TerminalBlock
                  command={step.commandOrCode}
                  output={step.expectedOutput}
                  title={`Step ${safeStepIdx + 1} Terminal`}
                />
              ) : (
                <CodeBlock
                  code={step.commandOrCode}
                  language={step.language}
                  filename={step.filename ?? `Step ${safeStepIdx + 1}`}
                />
              )}

              {showSandbox && (
                <div className="pt-2">
                  <SimulatedDockerTerminal
                    key={`${project.id}-${safeStepIdx}`}
                    state={projectSimStates[project.id] ?? buildSeededStateUpToStep(project.steps, safeStepIdx)}
                    onStateChange={(next) =>
                      setProjectSimStates((prev) => ({ ...prev, [project.id]: next }))
                    }
                    quickCommands={step.language === 'bash' ? [step.commandOrCode] : ['docker ps', 'docker images']}
                    showTopology={false}
                    initialBanner={`Simulated Sandbox (no live Docker engine). Seeded up to Step ${safeStepIdx + 1}.`}
                  />
                </div>
              )}
            </div>

            {/* 7. Expected Terminal Output (when command block above was YAML/Dockerfile/text) */}
            {step.language !== 'bash' && (
              <div className="space-y-2">
                <h4 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Expected Result
                </h4>
                <pre className="overflow-x-auto rounded-2xl bg-zinc-950 p-4 font-mono text-[13px] leading-relaxed text-zinc-200 dark:bg-zinc-900">
                  {step.expectedOutput}
                </pre>
              </div>
            )}

            {/* 9. Common Mistake & Troubleshooting */}
            {step.commonError && (
              <div className="space-y-2 rounded-2xl bg-amber-500/12 p-5">
                <div className="flex items-center gap-2 font-mono text-[13px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Common mistake &amp; fix</span>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  Symptom: <span className="font-mono font-normal">{step.commonError.symptom}</span>
                </p>
                <p className="text-sm leading-relaxed text-foreground">
                  Fix: {step.commonError.fix}
                </p>
              </div>
            )}

            {/* 10. Optional Step Checkpoint */}
            {step.checkpoint && (
              <div className="space-y-3 rounded-2xl bg-surface/70 p-5 sm:p-6">
                <p className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                  Step {safeStepIdx + 1} Checkpoint
                </p>
                <p className="text-base font-semibold text-foreground">{step.checkpoint.question}</p>

                <div className="space-y-2 pt-1">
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
                        className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${pillStyle}`}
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
                    className={`rounded-xl p-3.5 text-sm leading-relaxed ${
                      pickedAnswer === step.checkpoint.correctIndex
                        ? 'bg-emerald-500/12 text-foreground'
                        : 'bg-rose-500/12 text-foreground'
                    }`}
                  >
                    <strong>
                      {pickedAnswer === step.checkpoint.correctIndex ? 'Correct: ' : 'Not quite: '}
                    </strong>
                    {step.checkpoint.explanation}
                  </p>
                )}
              </div>
            )}

            {isProjectDone && safeStepIdx === totalSteps - 1 && (
              <div className="flex flex-col gap-3 rounded-2xl bg-emerald-500/15 p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="inline-flex items-center gap-2 text-base font-bold text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  Project {project.number} completed!
                </p>
                {Number(project.number) < GUIDED_PROJECTS.length && (
                  <button
                    type="button"
                    onClick={() => handleSelectProject(`lab-0${Number(project.number) + 1}`)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground hover:opacity-90 cursor-pointer"
                  >
                    <span>Start Project 0{Number(project.number) + 1}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {/* 11. Previous & Next Navigation Buttons */}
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

              <span className="inline-flex items-center gap-1.5 font-mono text-[13px] text-muted-foreground">
                <Layers className="h-4 w-4 text-brand" aria-hidden="true" />
                Step {safeStepIdx + 1} / {totalSteps}
              </span>

              <button
                type="button"
                onClick={handleAdvanceStep}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>
                  {safeStepIdx + 1 < totalSteps
                    ? 'Mark Complete & Next Step'
                    : 'Complete Project'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        </article>
      </div>
    </PageContainer>
  );
}
