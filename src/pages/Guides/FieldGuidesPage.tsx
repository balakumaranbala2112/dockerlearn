import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { CodeBlock } from '@/components/documentation/CodeBlock';
import { HelloWorldSequenceSvg } from '@/components/illustrations/diagrams/HelloWorldSequenceSvg';
import { FIELD_GUIDES, type GuideLevel } from '@/data/guides/fieldGuides';
import { DOCKER_OS_INSTALL_PATHS, type OsInstallId } from '@/data/guides/installDockerGuide';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';
import { cn } from '@/lib/utils';

const LEVELS: ('All' | GuideLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced', 'Production'];

export function FieldGuidesPage() {
  useDocumentTitle(
    'Docker Setup & Field Guides | DockerLearn',
    'Install Docker on Windows WSL2, macOS, Ubuntu, Debian, Fedora, and RHEL, plus troubleshooting playbooks, Buildx, and security hardening.',
    {
      canonicalPath: '/guides',
      jsonLd: buildPageResourceJsonLd({
        name: 'Docker Setup & Field Guides',
        description:
          'Practical OS installation walkthroughs, Hello World internals, networking troubleshooting, volume backups, and production checklists.',
        path: '/guides',
        resourceType: 'HowTo Guide Collection',
      }),
    },
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeLevel, setActiveLevel] = useState<'All' | GuideLevel>('All');
  const [activeOsId, setActiveOsId] = useState<OsInstallId>('windows-wsl2');
  const [checkpointPick, setCheckpointPick] = useState<Record<string, number | undefined>>({});

  const completedGuideIds = useLearningStore((s) => s.completedGuideIds);
  const toggleGuideComplete = useLearningStore((s) => s.toggleGuideComplete);

  const paramGuide = searchParams.get('guide');
  const [activeGuideId, setActiveGuideId] = useState<string>(
    paramGuide && FIELD_GUIDES.some((g) => g.id === paramGuide) ? paramGuide : FIELD_GUIDES[0].id
  );

  useEffect(() => {
    if (paramGuide && FIELD_GUIDES.some((g) => g.id === paramGuide)) {
      setActiveGuideId(paramGuide);
    }
  }, [paramGuide]);

  const visibleGuides =
    activeLevel === 'All'
      ? FIELD_GUIDES
      : FIELD_GUIDES.filter((guide) => guide.level === activeLevel);

  const currentGuide =
    visibleGuides.find((guide) => guide.id === activeGuideId) ?? visibleGuides[0] ?? FIELD_GUIDES[0];

  const isGuideCompleted = completedGuideIds.includes(currentGuide.id);
  const selectedOs =
    DOCKER_OS_INSTALL_PATHS.find((os) => os.id === activeOsId) ?? DOCKER_OS_INSTALL_PATHS[0];

  const handleSelectGuide = (id: string) => {
    setActiveGuideId(id);
    setSearchParams({ guide: id }, { replace: true });
  };

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mb-10 max-w-3xl space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand" className="font-mono">
            Setup &amp; Operational Playbooks
          </Badge>
          <span className="text-[13px] text-muted-foreground">
            {FIELD_GUIDES.length} guides · {completedGuideIds.length}/{FIELD_GUIDES.length} completed
          </span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Docker Field Guides
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          Practical installation walkthroughs for Windows, macOS, and Linux, Hello World internals,
          permissions, troubleshooting playbooks, Buildx multi-arch builds, and security guides.
        </p>
      </div>

      {/* Level Filter */}
      <div className="mb-8 flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter guides by level">
        {LEVELS.map((level) => {
          const active = activeLevel === level;
          return (
            <button
              key={level}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveLevel(level);
                const nextList =
                  level === 'All' ? FIELD_GUIDES : FIELD_GUIDES.filter((g) => g.level === level);
                if (nextList.length > 0 && !nextList.some((g) => g.id === activeGuideId)) {
                  handleSelectGuide(nextList[0].id);
                }
              }}
              className={cn(
                'min-h-[38px] rounded-full px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-foreground text-background'
                  : 'bg-surface text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
            >
              {level}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
        {/* Guide Selector Rail */}
        <aside className="min-w-0 space-y-1.5 lg:sticky lg:top-24" aria-label="Field guide topics">
          {visibleGuides.map((guide) => {
            const selected = guide.id === currentGuide.id;
            const done = completedGuideIds.includes(guide.id);
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => handleSelectGuide(guide.id)}
                className={cn(
                  'w-full rounded-xl p-3.5 text-left transition-colors cursor-pointer',
                  selected
                    ? 'bg-surface-elevated text-foreground ring-1 ring-border/70'
                    : 'bg-transparent text-muted-foreground hover:bg-surface hover:text-foreground'
                )}
              >
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-mono text-brand">{guide.level}</span>
                  <span className="inline-flex items-center gap-1.5">
                    {done && <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />}
                    <span>{guide.readMinutes} min</span>
                  </span>
                </div>
                <div className="mt-1 font-display text-sm font-semibold leading-snug text-foreground">
                  {guide.title}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active Guide Content */}
        <article className="min-w-0 max-w-3xl space-y-10">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted-foreground">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-medium text-brand">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  {currentGuide.relatedChapter}
                </span>
                <span>{currentGuide.level}</span>
                <span>{currentGuide.readMinutes} min read</span>
              </div>

              <button
                type="button"
                onClick={() => toggleGuideComplete(currentGuide.id)}
                className={cn(
                  'inline-flex min-h-[38px] items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer',
                  isGuideCompleted
                    ? 'bg-success-subtle text-success'
                    : 'bg-surface text-foreground hover:bg-accent'
                )}
              >
                {isGuideCompleted ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Guide Completed</span>
                  </>
                ) : (
                  <>
                    <Circle className="h-4 w-4" aria-hidden="true" />
                    <span>Mark Guide Complete</span>
                  </>
                )}
              </button>
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {currentGuide.title}
            </h2>
            <p className="text-base leading-relaxed text-foreground/90">
              {currentGuide.summary}
            </p>

            <div className="rounded-xl bg-surface p-4 text-sm leading-relaxed text-muted-foreground">
              <strong className="font-semibold text-foreground">When to reach for this: </strong>
              {currentGuide.whenToUse}
            </div>

            {(currentGuide.prerequisites || currentGuide.learningObjectives) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {currentGuide.prerequisites && currentGuide.prerequisites.length > 0 && (
                  <div className="rounded-xl bg-surface/65 p-4 space-y-2">
                    <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Prerequisites
                    </h3>
                    <ul className="space-y-1.5 text-sm text-prose list-disc pl-4">
                      {currentGuide.prerequisites.map((pre) => (
                        <li key={pre}>{pre}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {currentGuide.learningObjectives && currentGuide.learningObjectives.length > 0 && (
                  <div className="rounded-xl bg-surface/65 p-4 space-y-2">
                    <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                      Learning Objectives
                    </h3>
                    <ul className="space-y-1.5 text-sm text-prose list-disc pl-4">
                      {currentGuide.learningObjectives.map((obj) => (
                        <li key={obj}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </header>

          {currentGuide.diagramId === 'hello-world' && (
            <section className="rounded-2xl bg-surface/60 p-5">
              <h3 className="mb-2 font-display text-lg font-bold text-foreground">
                Behind the Scenes: Hello World Execution Flow
              </h3>
              <HelloWorldSequenceSvg />
            </section>
          )}

          {currentGuide.sections.map((section) => (
            <section key={section.heading} className="space-y-4">
              <h3 className="font-display text-xl font-semibold tracking-tight text-foreground">
                {section.heading}
              </h3>
              <p className="text-[16px] leading-[1.75] text-foreground/90">
                {section.explanation}
              </p>

              {section.code && (
                <CodeBlock
                  code={section.code.code}
                  language={section.code.language}
                  filename={section.code.filename}
                />
              )}

              {section.expectedOutput && (
                <div className="space-y-1.5">
                  <div className="font-mono text-[13px] font-semibold text-muted-foreground">
                    Expected Terminal Output
                  </div>
                  <pre className="overflow-x-auto rounded-xl bg-code-bg p-4 font-mono text-[13px] leading-relaxed text-prose">
                    {section.expectedOutput}
                  </pre>
                </div>
              )}

              {section.note && (
                <div className="flex items-start gap-3 rounded-xl bg-surface p-4 text-sm leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  <span>{section.note}</span>
                </div>
              )}
            </section>
          ))}

          {/* Multi-OS Interactive Install Path Switcher */}
          {currentGuide.hasOsSelector && (
            <section className="space-y-6 rounded-2xl bg-surface/65 p-5 sm:p-6">
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold text-foreground">
                  Choose Your Operating System
                </h3>
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Operating system install guide">
                  {DOCKER_OS_INSTALL_PATHS.map((os) => (
                    <button
                      key={os.id}
                      type="button"
                      role="tab"
                      aria-selected={os.id === selectedOs.id}
                      onClick={() => setActiveOsId(os.id)}
                      className={cn(
                        'min-h-[38px] rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer',
                        os.id === selectedOs.id
                          ? 'bg-brand text-brand-foreground'
                          : 'bg-background text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {os.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <h4 className="font-display text-lg font-bold text-foreground">
                    {selectedOs.label}
                  </h4>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-prose">
                    {selectedOs.prerequisites.map((req) => (
                      <li key={req}>{req}</li>
                    ))}
                  </ul>
                </div>

                <CodeBlock
                  code={selectedOs.installCode}
                  language="bash"
                  filename={selectedOs.installFilename}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-background p-4 space-y-1.5">
                    <div className="font-mono text-[13px] font-semibold text-brand">
                      Start &amp; Configure
                    </div>
                    <p className="text-sm text-prose">{selectedOs.startCommand}</p>
                    <p className="text-[13px] text-muted-foreground">{selectedOs.configureNotes}</p>
                  </div>

                  <div className="rounded-xl bg-background p-4 space-y-1.5">
                    <div className="font-mono text-[13px] font-semibold text-ch-05">
                      Verify Hello World
                    </div>
                    <code className="block overflow-x-auto font-mono text-[13px] text-foreground">
                      {selectedOs.verifyCommand}
                    </code>
                    <pre className="mt-2 overflow-x-auto rounded bg-code-bg p-2.5 font-mono text-[12.5px] text-prose">
                      {selectedOs.helloWorldOutput}
                    </pre>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-warning">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span>Common Errors on {selectedOs.shortLabel}</span>
                  </div>
                  <div className="space-y-2">
                    {selectedOs.troubleshooting.map((item) => (
                      <div key={item.symptom} className="rounded-xl bg-background p-3.5 text-sm">
                        <div className="font-mono text-[13px] font-semibold text-foreground">
                          {item.symptom}
                        </div>
                        <div className="mt-1 text-prose">{item.fix}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {currentGuide.troubleshooting && currentGuide.troubleshooting.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
                <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
                <span>Troubleshooting</span>
              </div>
              <div className="space-y-2.5">
                {currentGuide.troubleshooting.map((t) => (
                  <div key={t.symptom} className="rounded-xl bg-surface p-4 text-sm">
                    <div className="font-mono text-[13px] font-semibold text-foreground">
                      {t.symptom}
                    </div>
                    <p className="mt-1 text-prose">{t.fix}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Quick Command Cheat Sheet for this Guide */}
          <section className="space-y-4 rounded-xl bg-surface p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Terminal className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>Quick Commands</span>
            </div>
            <div className="space-y-3">
              {currentGuide.quickCommands.map((item) => (
                <div
                  key={item.cmd}
                  className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <code className="max-w-full overflow-x-auto rounded bg-background px-2.5 py-1 font-mono text-[13px] text-foreground">
                    {item.cmd}
                  </code>
                  <span className="text-sm text-muted-foreground">{item.purpose}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Completion Checkpoint Question */}
          {currentGuide.checkpoint && (
            <section className="space-y-4 rounded-2xl bg-brand-subtle/45 p-6">
              <div className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                Completion Checkpoint
              </div>
              <p className="font-display text-base font-semibold text-foreground">
                {currentGuide.checkpoint.question}
              </p>
              <div className="space-y-2">
                {currentGuide.checkpoint.options.map((opt, idx) => {
                  const chosen = checkpointPick[currentGuide.id];
                  const answered = chosen !== undefined;
                  const isCorrect = idx === currentGuide.checkpoint!.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => {
                        setCheckpointPick((prev) => ({ ...prev, [currentGuide.id]: idx }));
                        if (isCorrect && !isGuideCompleted) {
                          toggleGuideComplete(currentGuide.id);
                        }
                      }}
                      className={cn(
                        'w-full rounded-xl px-4 py-3 text-left text-sm transition-colors cursor-pointer disabled:cursor-default',
                        answered && isCorrect
                          ? 'bg-success-subtle text-foreground font-semibold'
                          : answered && chosen === idx
                            ? 'bg-danger-subtle text-foreground'
                            : 'bg-background hover:bg-surface'
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {checkpointPick[currentGuide.id] !== undefined && (
                <p className="text-sm leading-relaxed text-prose">
                  {currentGuide.checkpoint.explanation}
                </p>
              )}
            </section>
          )}

          {/* Cross-links */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to={currentGuide.relatedLessonUrl}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Read related core lesson</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/tools/terminal"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <Wrench className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>Practice in Terminal Simulator</span>
            </Link>
          </div>
        </article>
      </div>
    </PageContainer>
  );
}
