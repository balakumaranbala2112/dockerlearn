import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderGit2,
  Layers,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { GUIDED_PROJECTS, getProjectBySlugOrId, getProjectUrl } from '@/data/projects';
import { sanitizeProjectProgress, useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';
import { cn } from '@/lib/utils';

export function ProjectsPage() {
  useDocumentTitle(
    'Guided Docker Projects | DockerLearn',
    'Step-by-step hands-on Docker tutorials from Nginx basics and Node.js builds to MERN isolation, Compose, and AWS EC2 production.',
    {
      canonicalPath: '/projects',
      jsonLd: buildPageResourceJsonLd({
        name: 'Guided Docker Projects',
        description:
          'Eight practical Docker projects taught one step, one command, and one focused diagram at a time.',
        path: '/projects',
        resourceType: 'Interactive Guided Lab',
      }),
    },
  );

  const [searchParams] = useSearchParams();
  const legacyParam = searchParams.get('project');
  const legacyTarget = getProjectBySlugOrId(legacyParam);

  const completedLabIds = useLearningStore((s) => s.completedLabIds);
  const projectStepProgress = useLearningStore((s) => s.projectStepProgress);

  if (legacyTarget) {
    return <Navigate to={getProjectUrl(legacyTarget)} replace />;
  }

  return (
    <PageContainer className="py-12 sm:py-16">
      <div className="mx-auto max-w-6xl space-y-12">
        {/* Clean Editorial Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
              Guided Docker Projects
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Learn real Docker workflows one step at a time
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Pick a project below to open its dedicated workspace. Each step teaches one concrete
              command with a focused diagram before revealing the full architecture at completion.
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-surface px-4 py-3 text-sm font-medium text-foreground">
            <Layers className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>
              <strong className="font-mono text-brand">{completedLabIds.length}</strong> /{' '}
              {GUIDED_PROJECTS.length} completed
            </span>
          </div>
        </header>

        {/* Playground-Style 8 Project Cards */}
        <section aria-label="All guided projects">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {GUIDED_PROJECTS.map((project) => {
              const progress = sanitizeProjectProgress(
                projectStepProgress[project.id],
                project.steps.length,
              );
              const doneSteps = progress.completedSteps.length;
              const isDone =
                completedLabIds.includes(project.id) || doneSteps >= project.steps.length;
              const isStarted = !isDone && doneSteps > 0;
              const pct = Math.round((doneSteps / project.steps.length) * 100);
              const projectUrl = getProjectUrl(project);

              const statusLabel = isDone
                ? 'Completed'
                : isStarted
                  ? 'In progress'
                  : 'Not started';

              const ctaLabel = isDone
                ? 'Review Project'
                : isStarted
                  ? 'Continue Project'
                  : 'Start Project';

              return (
                <Link
                  key={project.id}
                  to={projectUrl}
                  className="group flex flex-col justify-between rounded-2xl bg-surface/65 p-6 transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[13px] font-semibold text-brand">
                        <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                        <span>Project {project.number}</span>
                      </span>

                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[12.5px] font-semibold',
                          isDone
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : isStarted
                              ? 'bg-brand-subtle text-brand'
                              : 'bg-background text-muted-foreground',
                        )}
                      >
                        {isDone && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                        {statusLabel}
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-bold text-foreground transition-colors group-hover:text-brand">
                      {project.title}
                    </h2>

                    <p className="line-clamp-2 text-sm leading-relaxed text-prose">
                      {project.summary}
                    </p>

                    {project.prerequisites && project.prerequisites.length > 0 && (
                      <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                        <strong className="font-semibold text-foreground">Requires: </strong>
                        {project.prerequisites.join(', ')}
                      </p>
                    )}

                    {project.outcomeSummary && (
                      <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                        <strong className="font-semibold text-foreground">You build: </strong>
                        {project.outcomeSummary}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
                      <div className="flex items-center gap-3">
                        <span className="rounded bg-background px-2 py-0.5 font-mono text-[12.5px] font-medium text-foreground">
                          {project.level}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          ~{project.estimatedMinutes} min
                        </span>
                      </div>
                      <span className="font-mono text-[12.5px]">
                        {doneSteps}/{project.steps.length} steps ({pct}%)
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          isDone ? 'bg-success' : 'bg-brand',
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-brand">
                      <span>{ctaLabel}</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
