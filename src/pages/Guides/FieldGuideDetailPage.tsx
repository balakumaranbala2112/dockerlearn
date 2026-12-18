import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Copy,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { CodeBlock } from '@/components/documentation/CodeBlock';
import { HelloWorldSequenceSvg } from '@/components/illustrations/diagrams/HelloWorldSequenceSvg';
import {
  FIELD_GUIDES,
  getGuideCategory,
  getGuideUrl,
} from '@/data/guides/fieldGuides';
import { DOCKER_OS_INSTALL_PATHS, type OsInstallId } from '@/data/guides/installDockerGuide';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';
import { cn } from '@/lib/utils';

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function FieldGuideDetailPage() {
  const { guideId } = useParams<{ guideId?: string }>();
  const guide = FIELD_GUIDES.find((g) => g.id === guideId);

  useDocumentTitle(
    guide ? `${guide.title} | DockerLearn Guides` : 'Docker Field Guides | DockerLearn',
    guide?.summary ?? 'Practical Docker installation and engineering guides.',
    guide
      ? {
          canonicalPath: getGuideUrl(guide.id),
          ogType: 'article',
          jsonLd: buildPageResourceJsonLd({
            name: guide.title,
            description: guide.summary,
            path: getGuideUrl(guide.id),
            resourceType: 'HowTo Guide',
          }),
        }
      : undefined,
  );

  const [activeOsId, setActiveOsId] = useState<OsInstallId>('windows-wsl2');
  const [checkpointPick, setCheckpointPick] = useState<Record<string, number | undefined>>({});
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [activeTocId, setActiveTocId] = useState<string>('guide-overview');

  const completedGuideIds = useLearningStore((s) => s.completedGuideIds);
  const toggleGuideComplete = useLearningStore((s) => s.toggleGuideComplete);

  const tocSections = useMemo(() => {
    if (!guide) return [];
    const items: { id: string; title: string }[] = [
      { id: 'guide-overview', title: 'Overview' },
      ...guide.sections.map((s) => ({
        id: `section-${slugifyHeading(s.heading)}`,
        title: s.heading,
      })),
    ];
    if (guide.hasOsSelector) {
      items.push({ id: 'guide-os-install', title: 'OS Setup Paths' });
    }
    if (guide.troubleshooting && guide.troubleshooting.length > 0) {
      items.push({ id: 'guide-troubleshooting', title: 'Troubleshooting' });
    }
    items.push({ id: 'guide-quick-commands', title: 'Quick Commands' });
    if (guide.checkpoint) {
      items.push({ id: 'guide-checkpoint', title: 'Checkpoint' });
    }
    return items;
  }, [guide]);

  useEffect(() => {
    if (tocSections.length === 0) return;
    setActiveTocId(tocSections[0].id);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveTocId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: [0, 0.25] },
    );

    const timer = window.setTimeout(() => {
      for (const item of tocSections) {
        const el = document.getElementById(item.id);
        if (el) observer.observe(el);
      }
    }, 60);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [tocSections]);

  if (!guide) {
    return <Navigate to="/guides" replace />;
  }

  const category = getGuideCategory(guide.id);
  const currentIdx = FIELD_GUIDES.findIndex((g) => g.id === guide.id);
  const prevGuide = currentIdx > 0 ? FIELD_GUIDES[currentIdx - 1] : null;
  const nextGuide =
    currentIdx >= 0 && currentIdx < FIELD_GUIDES.length - 1
      ? FIELD_GUIDES[currentIdx + 1]
      : null;

  const relatedGuides = FIELD_GUIDES.filter(
    (g) =>
      g.id !== guide.id &&
      (getGuideCategory(g.id) === category || g.level === guide.level),
  ).slice(0, 3);

  const isGuideCompleted = completedGuideIds.includes(guide.id);
  const selectedOs =
    DOCKER_OS_INSTALL_PATHS.find((os) => os.id === activeOsId) ?? DOCKER_OS_INSTALL_PATHS[0];

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Top Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground"
        >
          <Link to="/guides" className="font-medium hover:text-foreground transition-colors">
            Guides
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="text-muted-foreground">{category}</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="font-semibold text-foreground">{guide.title}</span>
        </nav>

        {/* Article Column + Active-Tracking TOC */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
          <article className="min-w-0 max-w-3xl space-y-10">
            <header id="guide-overview" className="scroll-mt-24 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted-foreground">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-brand-subtle px-3 py-0.5 font-mono text-[12.5px] font-semibold text-brand">
                    {category}
                  </span>
                  <span>{guide.level}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {guide.readMinutes} min read
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleGuideComplete(guide.id)}
                  className={cn(
                    'inline-flex min-h-[38px] items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer',
                    isGuideCompleted
                      ? 'bg-success-subtle text-success'
                      : 'bg-surface text-foreground hover:bg-accent',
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

              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {guide.title}
              </h1>
              <p className="text-[17px] leading-[1.75] text-foreground/90">{guide.summary}</p>

              <div className="rounded-xl bg-surface p-4 text-sm leading-relaxed text-muted-foreground">
                <strong className="font-semibold text-foreground">When to reach for this: </strong>
                {guide.whenToUse}
              </div>

              {(guide.prerequisites || guide.learningObjectives) && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {guide.prerequisites && guide.prerequisites.length > 0 && (
                    <div className="space-y-2 rounded-xl bg-surface/65 p-4">
                      <h2 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Prerequisites
                      </h2>
                      <ul className="list-disc space-y-1.5 pl-4 text-sm text-prose">
                        {guide.prerequisites.map((pre) => (
                          <li key={pre}>{pre}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {guide.learningObjectives && guide.learningObjectives.length > 0 && (
                    <div className="space-y-2 rounded-xl bg-surface/65 p-4">
                      <h2 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                        Learning Objectives
                      </h2>
                      <ul className="list-disc space-y-1.5 pl-4 text-sm text-prose">
                        {guide.learningObjectives.map((obj) => (
                          <li key={obj}>{obj}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </header>

            {guide.diagramId === 'hello-world' && (
              <section className="rounded-2xl bg-surface/60 p-5">
                <h2 className="mb-2 font-display text-lg font-bold text-foreground">
                  Behind the Scenes: Hello World Execution Flow
                </h2>
                <HelloWorldSequenceSvg />
              </section>
            )}

            {guide.sections.map((section) => {
              const secId = `section-${slugifyHeading(section.heading)}`;
              return (
                <section key={section.heading} id={secId} className="scroll-mt-24 space-y-4">
                  <h2 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    {section.heading}
                  </h2>
                  <p className="text-[16.5px] leading-[1.75] text-foreground/90">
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
              );
            })}

            {guide.hasOsSelector && (
              <section
                id="guide-os-install"
                className="scroll-mt-24 space-y-6 rounded-2xl bg-surface/65 p-5 sm:p-6"
              >
                <div className="space-y-2">
                  <h2 className="font-display text-xl font-bold text-foreground">
                    Choose Your Operating System
                  </h2>
                  <div
                    className="flex flex-wrap gap-2"
                    role="tablist"
                    aria-label="Operating system install guide"
                  >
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
                            : 'bg-background text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {os.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-5">
                  <div>
                    <h3 className="font-display text-lg font-bold text-foreground">
                      {selectedOs.label}
                    </h3>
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
                    <div className="space-y-1.5 rounded-xl bg-background p-4">
                      <div className="font-mono text-[13px] font-semibold text-brand">
                        Start &amp; Configure
                      </div>
                      <p className="text-sm text-prose">{selectedOs.startCommand}</p>
                      <p className="text-[13px] text-muted-foreground">
                        {selectedOs.configureNotes}
                      </p>
                    </div>

                    <div className="space-y-1.5 rounded-xl bg-background p-4">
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

            {guide.troubleshooting && guide.troubleshooting.length > 0 && (
              <section id="guide-troubleshooting" className="scroll-mt-24 space-y-3">
                <div className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
                  <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
                  <h2>Troubleshooting</h2>
                </div>
                <div className="space-y-2.5">
                  {guide.troubleshooting.map((t) => (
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

            <section
              id="guide-quick-commands"
              className="scroll-mt-24 space-y-4 rounded-2xl bg-surface p-5 sm:p-6"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Terminal className="h-4 w-4 text-brand" aria-hidden="true" />
                <h2>Quick Commands</h2>
              </div>
              <div className="space-y-3">
                {guide.quickCommands.map((item) => {
                  const isCopied = copiedCmd === item.cmd;
                  return (
                    <div
                      key={item.cmd}
                      className="flex flex-col gap-1.5 rounded-xl bg-background/80 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <code className="block overflow-x-auto font-mono text-[13px] font-semibold text-foreground">
                          {item.cmd}
                        </code>
                        <span className="block text-[13px] text-muted-foreground">
                          {item.purpose}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCommand(item.cmd)}
                        aria-label={`Copy command ${item.cmd}`}
                        className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1 text-[12.5px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {guide.checkpoint && (
              <section
                id="guide-checkpoint"
                className="scroll-mt-24 space-y-4 rounded-2xl bg-brand-subtle/45 p-6"
              >
                <div className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                  Completion Checkpoint
                </div>
                <p className="font-display text-base font-semibold text-foreground">
                  {guide.checkpoint.question}
                </p>
                <div className="space-y-2">
                  {guide.checkpoint.options.map((opt, idx) => {
                    const chosen = checkpointPick[guide.id];
                    const answered = chosen !== undefined;
                    const isCorrect = idx === guide.checkpoint!.correctIndex;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => {
                          setCheckpointPick((prev) => ({ ...prev, [guide.id]: idx }));
                          if (isCorrect && !isGuideCompleted) {
                            toggleGuideComplete(guide.id);
                          }
                        }}
                        className={cn(
                          'w-full rounded-xl px-4 py-3 text-left text-sm transition-colors cursor-pointer disabled:cursor-default',
                          answered && isCorrect
                            ? 'bg-success-subtle font-semibold text-foreground'
                            : answered && chosen === idx
                              ? 'bg-danger-subtle text-foreground'
                              : 'bg-background hover:bg-surface',
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {checkpointPick[guide.id] !== undefined && (
                  <p className="text-sm leading-relaxed text-prose">
                    {guide.checkpoint.explanation}
                  </p>
                )}
              </section>
            )}

            {/* Cross-links & Prev/Next Guide Navigation */}
            <div className="space-y-6 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={guide.relatedLessonUrl}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Read related core lesson</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/tools/terminal"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <Wrench className="h-4 w-4 text-brand" aria-hidden="true" />
                  <span>Practice in Terminal Simulator</span>
                </Link>
              </div>

              {(prevGuide || nextGuide) && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {prevGuide ? (
                    <Link
                      to={getGuideUrl(prevGuide.id)}
                      className="flex flex-col items-start gap-1 rounded-2xl bg-surface/65 p-4 text-left hover:bg-surface transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-muted-foreground">
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Previous guide
                      </span>
                      <span className="font-display text-sm font-bold text-foreground">
                        {prevGuide.title}
                      </span>
                    </Link>
                  ) : (
                    <div />
                  )}

                  {nextGuide && (
                    <Link
                      to={getGuideUrl(nextGuide.id)}
                      className="flex flex-col items-end gap-1 rounded-2xl bg-brand-subtle/45 p-4 text-right hover:bg-brand-subtle/75 transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-brand">
                        Next guide
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-sm font-bold text-foreground">
                        {nextGuide.title}
                      </span>
                    </Link>
                  )}
                </div>
              )}

              {/* Related Guides */}
              {relatedGuides.length > 0 && (
                <section aria-label="Related guides" className="space-y-3 pt-2">
                  <h2 className="font-display text-lg font-bold text-foreground">
                    Related Guides
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {relatedGuides.map((rel) => (
                      <Link
                        key={rel.id}
                        to={getGuideUrl(rel.id)}
                        className="flex flex-col justify-between rounded-xl bg-surface/60 p-4 hover:bg-surface transition-colors"
                      >
                        <div className="space-y-1">
                          <span className="font-mono text-[12.5px] font-semibold text-brand">
                            {getGuideCategory(rel.id)}
                          </span>
                          <p className="font-display text-sm font-bold text-foreground line-clamp-2">
                            {rel.title}
                          </p>
                        </div>
                        <span className="mt-2 font-mono text-[12.5px] text-muted-foreground">
                          {rel.readMinutes} min
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </article>

          {/* Active-Tracking Sticky Table of Contents */}
          <aside className="hidden lg:sticky lg:top-24 lg:block" aria-label="On this guide">
            <p className="mb-2.5 font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
              On This Guide
            </p>
            <nav className="space-y-1">
              {tocSections.map((sec) => {
                const isActive = activeTocId === sec.id;
                return (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveTocId(sec.id);
                      document.getElementById(sec.id)?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={cn(
                      'block rounded-lg px-2.5 py-1.5 text-[13px] transition-colors',
                      isActive
                        ? 'bg-brand-subtle font-semibold text-brand'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {sec.title}
                  </a>
                );
              })}
            </nav>
          </aside>
        </div>
      </div>
    </PageContainer>
  );
}
