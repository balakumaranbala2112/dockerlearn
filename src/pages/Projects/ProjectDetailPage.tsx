import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Info,
  Lock,
  MapPin,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { CodeBlock, TerminalBlock } from '@/components/documentation';
import {
  FinalProjectArchitectureDiagram,
  ProgressiveProjectArchitecture,
} from '@/components/projects/ProgressiveProjectArchitecture';
import {
  BeforeYouStartList,
  CommandBreakdownList,
  DoneWhenChecklist,
  ProjectCommandsList,
  ProjectFilesSection,
  StepCleanupNote,
  StepTroubleshootingAccordion,
} from '@/components/projects/ProjectStepCommands';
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
import { scrollToElement, scrollToTop } from '@/lib/scroll';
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
    const candidates =
      s.commands && s.commands.length > 0
        ? s.commands.map((c) => c.command)
        : s.language === 'bash'
          ? [s.commandOrCode]
          : [];
    for (const rawCmd of candidates) {
      const trimmed = rawCmd.trim();
      if (/^docker\b/i.test(trimmed)) {
        const normalized = trimmed.replace(/\$\(pwd\)/g, '/workspace');
        const res = executeSimulatedDockerCommand(state, normalized);
        state = res.nextState;
      }
    }
  }
  return state;
}

export function ProjectDetailPage() {
  const { projectSlug } = useParams<{ projectSlug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const project = getProjectBySlugOrId(projectSlug);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const userNavigatedRef = useRef(false);
  const lastHandledUrlKeyRef = useRef<string | null>(null);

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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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
    setMobileNavOpen(false);
  }, [project?.id]);

  // Redirect legacy numeric IDs (/projects/lab-04 -> /projects/node-mongodb)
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
  const highestUnlockedIdxForUrl = getHighestUnlockedStepIndex(
    savedProgress.completedSteps,
    totalSteps,
  );

  // Sync deep-link ?step=N (1-indexed) ONLY on initial load or external URL / history change
  const rawStepParam = searchParams.get('step');
  const activeStepId = project
    ? project.steps[
        Math.min(
          Math.max(0, savedProgress.currentStep),
          highestUnlockedIdxForUrl,
          totalSteps - 1,
        )
      ]?.id
    : undefined;

  useEffect(() => {
    if (!project || rawStepParam === null) {
      lastHandledUrlKeyRef.current = `${project?.id ?? ''}:${rawStepParam}`;
      return;
    }
    const urlKey = `${project.id}:${rawStepParam}`;
    if (lastHandledUrlKeyRef.current === urlKey) return;

    const parsed = Number.parseInt(rawStepParam, 10);
    if (!Number.isFinite(parsed)) {
      lastHandledUrlKeyRef.current = urlKey;
      return;
    }
    const clampedIdx = Math.min(Math.max(0, parsed - 1), highestUnlockedIdxForUrl);
    const nextStepParam = clampedIdx > 0 ? String(clampedIdx + 1) : null;
    lastHandledUrlKeyRef.current = `${project.id}:${nextStepParam}`;

    if (clampedIdx !== savedProgress.currentStep) {
      setProjectCurrentStep(project.id, clampedIdx, totalSteps);
    }
    if (parsed - 1 !== clampedIdx) {
      const next = new URLSearchParams(searchParams);
      if (clampedIdx > 0) next.set('step', String(clampedIdx + 1));
      else next.delete('step');
      setSearchParams(next, { replace: true });
    }
  }, [
    project,
    rawStepParam,
    highestUnlockedIdxForUrl,
    savedProgress.currentStep,
    setProjectCurrentStep,
    totalSteps,
    searchParams,
    setSearchParams,
  ]);

  useEffect(() => {
    if (!userNavigatedRef.current) return;
    userNavigatedRef.current = false;
    stepHeadingRef.current?.focus({ preventScroll: true });
  }, [activeStepId]);

  // Clean up any stale saved step indices safely without wiping valid progress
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
  const hasNewStepsForCompleted = completedLabIds.includes(project.id) && completedCount < totalSteps;

  const syncUrlToStep = (stepIdx: number) => {
    const nextStepParam = stepIdx > 0 ? String(stepIdx + 1) : null;
    lastHandledUrlKeyRef.current = `${project.id}:${nextStepParam}`;
    const next = new URLSearchParams(searchParams);
    if (nextStepParam) {
      next.set('step', nextStepParam);
    } else {
      next.delete('step');
    }
    setSearchParams(next, { replace: true });
  };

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
    userNavigatedRef.current = true;
    setProjectCurrentStep(project.id, idx, totalSteps);
    syncUrlToStep(idx);
    setMobileNavOpen(false);
    scrollToTop(false);
  };

  const handlePreviousStep = () => {
    if (safeStepIdx <= 0) return;
    const prevIdx = safeStepIdx - 1;
    userNavigatedRef.current = true;
    setProjectCurrentStep(project.id, prevIdx, totalSteps);
    syncUrlToStep(prevIdx);
    scrollToTop(false);
  };

  const handleAdvanceStep = () => {
    const nextIdx = safeStepIdx + 1;
    markProjectStepComplete(project.id, safeStepIdx, totalSteps, { advance: true });
    if (nextIdx < totalSteps) {
      userNavigatedRef.current = true;
      syncUrlToStep(nextIdx);
      scrollToTop(false);
    } else {
      window.setTimeout(() => {
        scrollToElement(document.getElementById('project-completion-summary'));
      }, 60);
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
    userNavigatedRef.current = true;
    resetProjectProgress(project.id);
    syncUrlToStep(0);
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
    scrollToTop(false);
  };

  const troubleshootingItems = project.steps
    .filter((st) => Boolean(st.commonError))
    .map((st) => ({
      stepTitle: st.title,
      symptom: st.commonError!.symptom,
      fix: st.commonError!.fix,
    }));

  const stepListMarkup = (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="font-mono text-[12.5px] font-bold uppercase tracking-wider text-brand">
          Project {project.number}
        </p>
        <h2 className="font-display text-base font-bold leading-snug text-foreground">
          {project.title}
        </h2>
        <div className="flex items-center justify-between text-[13px] text-muted-foreground">
          <span>
            Progress:{' '}
            <strong className="font-mono text-foreground">
              {completedCount}/{totalSteps}
            </strong>
          </span>
          <span className="font-mono text-brand font-semibold">{pct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300',
              isProjectDone ? 'bg-success' : 'bg-brand',
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <nav aria-label="Steps in current project" className="space-y-1">
        {project.steps.map((st, idx) => {
          const done = savedProgress.completedSteps.includes(idx);
          const current = idx === safeStepIdx;
          const unlocked = idx <= highestUnlockedIdx;
          const labelNum = String(idx + 1).padStart(2, '0');

          return (
            <button
              key={st.id}
              type="button"
              disabled={!unlocked}
              onClick={() => handleSelectStep(idx)}
              aria-current={current ? 'step' : undefined}
              aria-label={`Step ${labelNum}: ${st.title}${!unlocked ? ' (locked)' : done ? ' (completed)' : ''}`}
              className={cn(
                'flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] transition-colors',
                current
                  ? 'bg-brand-subtle font-semibold text-brand cursor-pointer'
                  : unlocked
                    ? 'text-foreground hover:bg-surface cursor-pointer'
                    : 'text-muted-foreground/60 cursor-not-allowed opacity-70',
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="font-mono text-[12.5px] font-semibold opacity-75">
                  {labelNum}
                </span>
                <span className="truncate">{st.title}</span>
              </span>

              <span className="shrink-0" aria-hidden="true">
                {done ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : current ? (
                  <span className="inline-block h-2 w-2 rounded-full bg-brand" />
                ) : !unlocked ? (
                  <Lock className="h-3.5 w-3.5 opacity-70" />
                ) : null}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="space-y-1.5 pt-2 text-[13px]">
        <Link
          to={project.relatedDoc}
          className="flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <BookOpen className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          <span>Related Documentation</span>
        </Link>
        <button
          type="button"
          onClick={handleResetCurrentProject}
          className="flex min-h-[36px] w-full items-center gap-2 rounded-lg px-2 py-1 text-left font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Project</span>
        </button>
        <Link
          to="/projects"
          className="flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All Projects</span>
        </Link>
      </div>
    </div>
  );

  return (
    <PageContainer className="py-8 pb-24 sm:py-12 lg:pb-12">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="sr-only" aria-live="polite">
          Step {safeStepIdx + 1} of {totalSteps}: {step.title}
        </div>
        {/* Top Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground"
        >
          <Link to="/projects" className="font-medium hover:text-foreground transition-colors">
            Projects
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="font-semibold text-foreground">
            {project.number}. {project.title}
          </span>
        </nav>

        {/* Mobile Collapsible Project Contents Drawer */}
        <div className="lg:hidden">
          <button
            type="button"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((o) => !o)}
            className="flex min-h-[44px] w-full items-center justify-between rounded-2xl bg-surface px-4 py-2.5 text-sm font-semibold text-foreground cursor-pointer"
          >
            <span>
              Project Contents · Step {safeStepIdx + 1} of {totalSteps}
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-muted-foreground transition-transform',
                mobileNavOpen && 'rotate-180',
              )}
              aria-hidden="true"
            />
          </button>

          {mobileNavOpen && (
            <div className="mt-2 rounded-2xl bg-surface/65 p-4">{stepListMarkup}</div>
          )}
        </div>

        {/* Documentation-Style Two-Column Workspace */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
          {/* LEFT SIDE: Persistent Project Contents Sidebar */}
          <aside
            aria-label="Project contents"
            className="hidden lg:sticky lg:top-20 lg:block rounded-2xl bg-surface/45 p-5"
          >
            {stepListMarkup}
          </aside>

          {/* RIGHT SIDE: Focused Beginner-Friendly Learning Content */}
          <main className="min-w-0 max-w-3xl space-y-8">
            {hasNewStepsForCompleted && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-2xl bg-brand-subtle/60 px-4 py-3 text-sm text-foreground"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <span>New steps were added. Your earlier progress is kept.</span>
              </div>
            )}

            <div key={step.id} className="space-y-8">
            {/* 1. Step Heading */}
            <header className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
                <span className="rounded-full bg-brand-subtle px-3 py-0.5 font-mono font-semibold text-brand">
                  Step {safeStepIdx + 1} of {totalSteps}
                </span>
                <span className="rounded bg-surface px-2.5 py-0.5 font-mono text-[12.5px] font-medium text-foreground">
                  {project.level}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  ~{project.estimatedMinutes} min total
                </span>
                {isStepDone && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-0.5 text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Completed
                  </span>
                )}
              </div>

              <h1
                ref={stepHeadingRef}
                tabIndex={-1}
                className="font-display text-2xl font-bold tracking-tight text-foreground outline-none sm:text-3xl"
              >
                {step.title}
              </h1>
            </header>

            {/* 2. Introduction */}
            <section aria-label="Step introduction">
              <p className="text-[17px] leading-[1.75] text-foreground/95">{step.intro}</p>
            </section>

            {/* 3 & 4. Objective + Why This Matters + Prerequisites & Where to Run */}
            <section aria-label="Learning objective and context" className="space-y-4">
              <div className="rounded-2xl bg-surface/65 p-5 space-y-3">
                <div>
                  <h2 className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
                    Learning Objective
                  </h2>
                  <p className="mt-1 text-base font-medium leading-relaxed text-foreground">
                    {step.goal}
                  </p>
                </div>

                <div>
                  <h2 className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Why This Matters
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-prose">{step.whyItMatters}</p>
                </div>

                <div className="flex flex-col gap-2 pt-1 text-[13px] text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-5">
                  <span className="inline-flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                    <span>
                      <strong className="font-semibold text-foreground">Where to run: </strong>
                      {step.whereToRun}
                    </span>
                  </span>
                  {step.prerequisites && (
                    <span>
                      <strong className="font-semibold text-foreground">Before starting: </strong>
                      {step.prerequisites}
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* 3b. Before You Start Checklist */}
            <BeforeYouStartList items={step.beforeYouStart} />

            {/* 4. Files to Create (Full Contents + Collapsible Explanation) */}
            <ProjectFilesSection files={step.files} />

            {/* 5 & 7. Commands / Configuration + Expected Output */}
            <section aria-label="Step command and expected output" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-foreground">
                  {step.commands && step.commands.length > 0
                    ? 'Commands to run'
                    : step.language === 'bash'
                      ? 'Command to execute'
                      : 'Configuration file'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowSandbox((s) => !s)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-surface px-3 py-1 text-[13px] font-semibold text-foreground hover:text-brand transition-colors cursor-pointer"
                >
                  <Terminal className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  <span>{showSandbox ? 'Hide browser simulator' : 'Practice in simulator'}</span>
                </button>
              </div>

              {step.commands && step.commands.length > 0 ? (
                <ProjectCommandsList commands={step.commands} stepIndex={safeStepIdx} />
              ) : step.language === 'bash' ? (
                <TerminalBlock
                  command={step.commandOrCode}
                  output={step.expectedOutput}
                  title={`Step ${safeStepIdx + 1} Expected Terminal Output`}
                />
              ) : (
                <>
                  <CodeBlock
                    code={step.commandOrCode}
                    language={step.language}
                    filename={step.filename ?? `Step ${safeStepIdx + 1}`}
                  />
                  <div className="space-y-1.5">
                    <h3 className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Expected result
                    </h3>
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
                      step.commands && step.commands.length > 0
                        ? step.commands.map((c) => c.command)
                        : step.language === 'bash'
                          ? [step.commandOrCode]
                          : ['docker ps', 'docker images']
                    }
                    showTopology={false}
                    initialBanner={`Browser Simulator (not live local Docker execution). Seeded up to Step ${safeStepIdx + 1}.`}
                  />
                </div>
              )}

              {/* 6. Command Breakdown (for steps without per-command breakdowns or summary breakdown) */}
              {(!step.commands || step.commands.length === 0) && (
                <CommandBreakdownList items={step.commandBreakdown} />
              )}

              {/* 8. Output Explanation */}
              <div className="space-y-1.5">
                <h3 className="font-display text-base font-bold text-foreground">
                  Understanding the output
                </h3>
                <p className="text-[15.5px] leading-relaxed text-prose">
                  {step.outputExplanation}
                </p>
              </div>
            </section>

            {/* 8b. Done When Interactive Checklist */}
            <DoneWhenChecklist items={step.doneWhen} stepId={step.id} />

            {/* 9. Small Relevant Step-Specific Diagram */}
            <section aria-label="Step diagram">
              <ProgressiveProjectArchitecture
                project={project}
                step={step}
                stepIndex={safeStepIdx}
              />
            </section>

            {/* 10. What Happens Internally in Docker */}
            <section aria-label="Internal Docker behavior" className="space-y-2.5">
              <h2 className="font-display text-lg font-bold text-foreground">
                What happens internally in Docker
              </h2>
              <p className="text-[16px] leading-[1.7] text-prose">{step.whatThisDoes}</p>
              {project.id === 'lab-04' && safeStepIdx >= 3 && (
                <p className="rounded-xl bg-surface/65 px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
                  <strong className="font-semibold text-foreground">Host Note: </strong>
                  <code>eth0 -&gt; veth -&gt; Linux bridge -&gt; iptables</code> paths depict a native
                  Linux Docker Engine host. Docker Desktop on macOS or Windows runs a slim Linux VM
                  to host that bridge.
                </p>
              )}
            </section>

            {/* 11. Verification Command */}
            {step.verifyCommand && (
              <section aria-label="Verify your work" className="space-y-2.5">
                <h2 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                  Verify your work
                </h2>
                <TerminalBlock
                  command={step.verifyCommand}
                  output={step.verifyOutput ?? '(Verified cleanly)'}
                  title="Verification check"
                />
                {step.verifyExplanation && (
                  <p className="text-sm leading-relaxed text-prose">{step.verifyExplanation}</p>
                )}
              </section>
            )}

            {/* 12. Troubleshooting + Optional Cleanup + Key Takeaways + Quick Check */}
            <StepTroubleshootingAccordion
              items={step.troubleshooting}
              fallback={step.commonError}
            />

            <StepCleanupNote cleanup={step.cleanup} />

            {step.keyTakeaways.length > 0 && (
              <section
                aria-label="Step key takeaways"
                className="space-y-2 rounded-2xl bg-surface/55 p-4 sm:p-5"
              >
                <h2 className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
                  Key Takeaways
                </h2>
                <ul className="space-y-1.5">
                  {step.keyTakeaways.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2 text-sm leading-relaxed text-foreground"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                {step.nextStepHint && (
                  <p className="pt-1 text-[13.5px] text-muted-foreground">
                    <strong className="font-semibold text-foreground">Up next: </strong>
                    {step.nextStepHint}
                  </p>
                )}
              </section>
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

            {/* 13. Previous & Next Navigation */}
            <div className="space-y-2 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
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
              {step.checkpoint && pickedAnswer === undefined && (
                <p className="text-[12.5px] text-muted-foreground sm:text-right">
                  Optional quick check above is unanswered. Click Next Step anytime to continue.
                </p>
              )}
            </div>
            </div>

            {/* Dedicated Final Architecture Section (ONLY shown once all project steps are complete) */}
            {isProjectDone && (
              <section
                id="project-completion-summary"
                aria-label="Project completion summary"
                className="space-y-8 rounded-3xl bg-surface/55 p-6 sm:p-8 scroll-mt-24"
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

                <FinalProjectArchitectureDiagram project={project} />

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-2.5 rounded-2xl bg-background p-5">
                    <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                      What You Built
                    </h3>
                    <ul className="space-y-2">
                      {project.learningObjectives.map((obj) => (
                        <li
                          key={obj}
                          className="flex items-start gap-2 text-sm leading-relaxed text-foreground"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-success"
                            aria-hidden="true"
                          />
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

                {troubleshootingItems.length > 0 && (
                  <div className="space-y-2.5 rounded-2xl bg-background p-5">
                    <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      Troubleshooting Reference
                    </h3>
                    <div className="space-y-2.5">
                      {troubleshootingItems.map((item) => (
                        <div key={item.symptom} className="text-sm">
                          <span className="font-semibold text-foreground">{item.symptom}: </span>
                          <span className="text-prose">{item.fix}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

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
          </main>
        </div>
      </div>

      {/* Sticky mobile bottom navigation bar so Previous/Next stay reachable on long steps */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 bg-background/95 px-4 py-2.5 backdrop-blur-md shadow-[0_-4px_20px_-8px_rgba(28,25,23,0.12)] dark:shadow-[0_-4px_20px_-8px_rgba(0,0,0,0.45)] lg:hidden">
        <button
          type="button"
          disabled={safeStepIdx === 0}
          onClick={handlePreviousStep}
          aria-label="Mobile Previous Step"
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-surface px-3 py-2 text-sm font-medium text-foreground disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Prev</span>
        </button>
        <span className="font-mono text-[12.5px] font-semibold text-muted-foreground">
          {safeStepIdx + 1}/{totalSteps}
        </span>
        <button
          type="button"
          onClick={handleAdvanceStep}
          aria-label="Mobile Next Step"
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-sm font-semibold text-brand-foreground cursor-pointer"
        >
          <span>{safeStepIdx + 1 < totalSteps ? 'Next' : 'Finish'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </PageContainer>
  );
}
