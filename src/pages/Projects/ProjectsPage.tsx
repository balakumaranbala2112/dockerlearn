import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FolderGit2,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { CodeBlock, TerminalBlock } from '@/components/documentation';
import { StepInsideVisual } from '@/components/projects/StepInsideVisual';
import { SimulatedDockerTerminal } from '@/components/tools/SimulatedDockerTerminal';
import { GUIDED_PROJECTS, type GuidedProject } from '@/data/projects';
import {
  createInitialSimState,
  executeSimulatedDockerCommand,
  type SimState,
} from '@/lib/dockerSim/engine';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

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
  useDocumentTitle('Guided Docker Projects - DockerLearn');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(GUIDED_PROJECTS[0].id);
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

  const project: GuidedProject =
    GUIDED_PROJECTS.find((p) => p.id === selectedProjectId) ?? GUIDED_PROJECTS[0];

  const savedProgress = projectStepProgress[project.id] ?? { currentStep: 0, completedSteps: [] };
  const safeStepIdx = Math.min(savedProgress.currentStep, project.steps.length - 1);
  const step = project.steps[safeStepIdx];
  const totalSteps = project.steps.length;
  const completedCount = savedProgress.completedSteps.length;
  const pct = Math.round((completedCount / totalSteps) * 100);
  const isProjectDone =
    completedLabIds.includes(project.id) || completedCount >= totalSteps;

  const pickedAnswer = checkpointPick[step.id];
  const isStepDone = savedProgress.completedSteps.includes(safeStepIdx);

  useEffect(() => {
    setShowSandbox(false);
  }, [project.id]);

  const handleSelectProject = (projId: string) => {
    setSelectedProjectId(projId);
  };

  const handleCheckpointSelect = (optIdx: number) => {
    setCheckpointPick((prev) => ({ ...prev, [step.id]: optIdx }));
    if (optIdx === step.checkpoint.correctIndex && !isStepDone) {
      // Automatically credit completion in store without prematurely jumping away before user reads explanation
      const current = useLearningStore.getState().projectStepProgress[project.id] ?? {
        currentStep: safeStepIdx,
        completedSteps: [],
      };
      const nextCompleted = current.completedSteps.includes(safeStepIdx)
        ? current.completedSteps
        : [...current.completedSteps, safeStepIdx].sort((a, b) => a - b);
      useLearningStore.setState((state) => ({
        projectStepProgress: {
          ...state.projectStepProgress,
          [project.id]: {
            currentStep: safeStepIdx,
            completedSteps: nextCompleted,
          },
        },
      }));
      if (nextCompleted.length >= totalSteps) {
        useLearningStore.getState().markLabComplete(project.id);
      }
    }
  };

  const handleAdvanceStep = () => {
    markProjectStepComplete(project.id, safeStepIdx, totalSteps);
  };

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="space-y-10">
        {/* Top Editorial Header (borderless) */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Guided Hands-On Projects
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              8 projects, one small step at a time
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Built for complete beginners. Follow each project one focused step at a time with
              plain explanations, inside diagrams, common error fixes, and quick checkpoints. Your
              progress saves automatically in this browser.
            </p>
          </div>

          <div className="shrink-0 rounded-2xl bg-surface px-4 py-3 text-sm font-medium text-foreground">
            <span className="font-mono font-bold text-primary">{completedLabIds.length}</span> /{' '}
            {GUIDED_PROJECTS.length} projects finished
          </div>
        </header>

        {/* Horizontal Wrapping Project Selector (Borderless tonal pills) */}
        <section aria-label="Choose a guided project" className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {GUIDED_PROJECTS.map((proj) => {
              const pState = projectStepProgress[proj.id] ?? { currentStep: 0, completedSteps: [] };
              const doneSteps = pState.completedSteps.length;
              const finished =
                completedLabIds.includes(proj.id) || doneSteps >= proj.steps.length;
              const selected = proj.id === project.id;

              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => handleSelectProject(proj.id)}
                  className={`flex min-h-[84px] flex-col justify-between gap-2 rounded-2xl p-4 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-surface/75 text-foreground hover:bg-surface'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold ${
                        selected ? 'text-primary-foreground/90' : 'text-primary'
                      }`}
                    >
                      <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Project {proj.number}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-xs font-semibold ${
                        selected
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : finished
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-background text-muted-foreground'
                      }`}
                    >
                      {finished && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      {doneSteps}/{proj.steps.length}
                    </span>
                  </div>

                  <span className="text-sm font-semibold leading-snug">{proj.title}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Main 2-Column Guided Wizard */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Side Step Progress Rail */}
          <aside
            aria-label="Project step progress"
            className="space-y-5 rounded-3xl bg-surface/75 p-5 lg:col-span-4 lg:self-start lg:sticky lg:top-24"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-background px-3 py-1 font-mono text-xs font-semibold text-primary">
                  {project.level}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  ~{project.estimatedMinutes} min
                </span>
              </div>
              <h2 className="font-display text-lg font-bold text-foreground">
                {project.number}. {project.title}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{project.summary}</p>
              {project.prerequisites && project.prerequisites.length > 0 && (
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  <span className="font-semibold text-foreground">Helpful first: </span>
                  {project.prerequisites.join(', ')}
                </p>
              )}
            </div>

            {/* Step Progress Meter */}
            <div className="space-y-2 rounded-2xl bg-background/80 p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-foreground">Saved in browser</span>
                <span className="font-mono text-primary">
                  {completedCount}/{totalSteps} ({pct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {/* Clickable Step Navigator */}
            <nav aria-label="Steps in current project" className="space-y-1.5">
              {project.steps.map((st, idx) => {
                const done = savedProgress.completedSteps.includes(idx);
                const current = idx === safeStepIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setProjectCurrentStep(project.id, idx)}
                    className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                      current
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : done
                          ? 'bg-background/90 text-foreground hover:bg-background'
                          : 'text-muted-foreground hover:bg-background/70 hover:text-foreground'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                        current
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : done
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-surface text-muted-foreground'
                      }`}
                    >
                      {done && !current ? '✓' : idx + 1}
                    </span>
                    <span className="truncate">{st.title}</span>
                  </button>
                );
              })}
            </nav>

            {/* Footer Controls on Sidebar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <Link
                to={project.relatedDoc}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-background px-3 py-2 text-xs font-semibold text-foreground hover:text-primary transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Related Lesson
              </Link>

              <button
                type="button"
                onClick={() => {
                  resetProjectProgress(project.id);
                  setCheckpointPick({});
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-background px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset project
              </button>
            </div>
          </aside>

          {/* Single-Step Guided Workspace */}
          <main className="space-y-6 lg:col-span-8">
            <article className="space-y-6 rounded-3xl bg-surface/55 p-5 sm:p-8">
              {/* Step Header + Goal */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-primary/12 px-3 py-1 font-mono text-xs font-semibold text-primary">
                    Step {safeStepIdx + 1} of {totalSteps}
                  </span>

                  {isStepDone && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Step completed
                    </span>
                  )}
                </div>

                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {step.title}
                </h2>

                <div className="rounded-2xl bg-background/90 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    Goal
                  </p>
                  <p className="mt-1 text-base font-medium leading-relaxed text-foreground">
                    {step.goal}
                  </p>
                </div>
              </div>

              {/* Exact Command or Code with Copy Button */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {step.language === 'bash' ? 'Exact Command' : 'Exact Code'}
                </p>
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
              </div>

              {/* Plain-English What This Does */}
              <div className="space-y-2 rounded-2xl bg-background/85 p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  What this does (plain words)
                </h3>
                <p className="text-base leading-relaxed text-foreground">{step.whatThisDoes}</p>
              </div>

              {/* Expected Output (for file/code steps where TerminalBlock didn't print output inline) */}
              {step.language !== 'bash' && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Expected Result
                  </h3>
                  <pre className="overflow-x-auto rounded-2xl bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200 dark:bg-zinc-900">
                    {step.expectedOutput}
                  </pre>
                </div>
              )}

              {/* What is happening inside */}
              <StepInsideVisual visual={step.whatsHappeningInside} />

              {/* Common Error & Fix */}
              <div className="space-y-2 rounded-2xl bg-amber-500/12 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Common error &amp; how to fix it</span>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  Symptom: <span className="font-mono font-normal">{step.commonError.symptom}</span>
                </p>
                <p className="text-sm leading-relaxed text-foreground">
                  Fix: {step.commonError.fix}
                </p>
              </div>

              {/* Interactive Checkpoint Question */}
              <div className="space-y-3 rounded-2xl bg-background p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Step {safeStepIdx + 1} Checkpoint
                </p>
                <p className="text-base font-semibold text-foreground">{step.checkpoint.question}</p>

                <div className="space-y-2 pt-1">
                  {step.checkpoint.options.map((opt, optIdx) => {
                    const isSelected = pickedAnswer === optIdx;
                    const isRight = optIdx === step.checkpoint.correctIndex;
                    let pillStyle = 'bg-surface/80 text-foreground hover:bg-surface';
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
                        className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${pillStyle}`}
                      >
                        <span className="font-mono text-xs font-bold opacity-75">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {pickedAnswer !== undefined && (
                  <p
                    className={`rounded-xl p-3 text-sm leading-relaxed ${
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

              {/* Optional Browser Sandbox Toggle */}
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setShowSandbox((s) => !s)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-background px-4 py-2 text-xs font-semibold text-foreground hover:text-primary transition-colors cursor-pointer"
                >
                  <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>
                    {showSandbox ? 'Hide simulated sandbox' : 'Practice command in simulated sandbox'}
                  </span>
                </button>

                {showSandbox && (
                  <SimulatedDockerTerminal
                    key={project.id}
                    state={projectSimStates[project.id] ?? buildSeededStateUpToStep(project.steps, safeStepIdx)}
                    onStateChange={(next) =>
                      setProjectSimStates((prev) => ({ ...prev, [project.id]: next }))
                    }
                    quickCommands={step.language === 'bash' ? [step.commandOrCode] : ['docker ps', 'docker images']}
                    showTopology={false}
                    initialBanner={`Sandbox ready for Project ${project.number} (pre-seeded up to Step ${safeStepIdx + 1}).`}
                  />
                )}
              </div>

              {/* Project Completion Banner when all steps completed */}
              {isProjectDone && safeStepIdx === totalSteps - 1 && (
                <div className="flex flex-col gap-3 rounded-2xl bg-emerald-500/15 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-200">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Project {project.number} completed!
                    </p>
                    <p className="text-sm text-foreground">
                      Every step in {project.title} is saved to this browser. Ready for the next project?
                    </p>
                  </div>
                  {Number(project.number) < GUIDED_PROJECTS.length && (
                    <button
                      type="button"
                      onClick={() => handleSelectProject(`lab-0${Number(project.number) + 1}`)}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
                    >
                      <span>Start Project 0{Number(project.number) + 1}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              {/* Step Previous / Next Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={safeStepIdx === 0}
                  onClick={() => setProjectCurrentStep(project.id, safeStepIdx - 1)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-background px-4 py-2.5 text-sm font-medium text-foreground disabled:opacity-40 hover:bg-muted transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous Step</span>
                </button>

                <button
                  type="button"
                  onClick={handleAdvanceStep}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span>
                    {safeStepIdx + 1 < totalSteps
                      ? 'Mark Complete & Next Step'
                      : 'Complete Project'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          </main>
        </div>
      </div>
    </PageContainer>
  );
}
