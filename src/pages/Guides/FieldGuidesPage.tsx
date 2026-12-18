import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Copy,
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

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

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
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [activeTocId, setActiveTocId] = useState<string>('guide-overview');

  const completedGuideIds = useLearningStore((s) => s.completedGuideIds);
  const toggleGuideComplete = useLearningStore((s) => s.toggleGuideComplete);

  const paramGuide = searchParams.get('guide');
  const [activeGuideId, setActiveGuideId] = useState<string>(
    paramGuide && FIELD_GUIDES.some((g) => g.id === paramGuide) ? paramGuide : FIELD_GUIDES[0].id,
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

  const currentIndex = visibleGuides.findIndex((g) => g.id === currentGuide.id);
  const prevGuide = currentIndex > 0 ? visibleGuides[currentIndex - 1] : null;
  const nextGuide =
    currentIndex >= 0 && currentIndex < visibleGuides.length - 1
      ? visibleGuides[currentIndex + 1]
      : null;

  const isGuideCompleted = completedGuideIds.includes(currentGuide.id);
  const selectedOs =
    DOCKER_OS_INSTALL_PATHS.find((os) => os.id === activeOsId) ?? DOCKER_OS_INSTALL_PATHS[0];

  const tocSections = useMemo(() => {
    const items: { id: string; title: string }[] = [
      { id: 'guide-overview', title: 'Overview' },
      ...currentGuide.sections.map((s) => ({
        id: `section-${slugifyHeading(s.heading)}`,
        title: s.heading,
      })),
    ];
    if (currentGuide.hasOsSelector) {
      items.push({ id: 'guide-os-install', title: 'OS Setup Paths' });
    }
    if (currentGuide.troubleshooting && currentGuide.troubleshooting.length > 0) {
      items.push({ id: 'guide-troubleshooting', title: 'Troubleshooting' });
    }
    items.push({ id: 'guide-quick-commands', title: 'Quick Commands' });
    if (currentGuide.checkpoint) {
      items.push({ id: 'guide-checkpoint', title: 'Checkpoint' });
    }
    return items;
  }, [currentGuide]);

  // Active TOC scroll spy via IntersectionObserver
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

  const handleSelectGuide = (id: string) => {
    setActiveGuideId(id);
    setSearchParams({ guide: id }, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-5xl space-y-10">
        {/* Top Hero + Integrated Guide Picker (No Fixed Twin-Column Cramping) */}
        <header className="space-y-6">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="brand" className="font-mono">
                Setup &amp; Operational Playbooks
              </Badge>
              <span className="font-mono text-[13px] text-muted-foreground">
                {FIELD_GUIDES.length} guides · {completedGuideIds.length}/{FIELD_GUIDES.length} completed
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Docker Field Guides
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Clean operational walkthroughs for OS setup, Hello World internals, Buildx, networking
              debugging, backups, and hardening.
            </p>
          </div>

          {/* Filter & Instant Guide Selector Surface */}
          <div className="space-y-4 rounded-2xl bg-surface/65 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Filter guides by level"
              >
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
                          level === 'All'
                            ? FIELD_GUIDES
                            : FIELD_GUIDES.filter((g) => g.level === level);
                        if (nextList.length > 0 && !nextList.some((g) => g.id === activeGuideId)) {
                          handleSelectGuide(nextList[0].id);
                        }
                      }}
                      className={cn(
                        'min-h-[36px] rounded-full px-3.5 py-1 text-[13px] font-medium transition-colors cursor-pointer',
                        active
                          ? 'bg-foreground text-background'
                          : 'bg-background text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>

              <label className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
                <span className="shrink-0">Jump to guide:</span>
                <select
                  aria-label="Select a Docker field guide"
                  value={currentGuide.id}
                  onChange={(e) => handleSelectGuide(e.target.value)}
                  className="min-h-[38px] max-w-xs rounded-xl bg-background px-3 py-1.5 text-[13px] font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-brand/40 cursor-pointer"
                >
                  {visibleGuides.map((g, idx) => (
                    <option key={g.id} value={g.id}>
                      {idx + 1}. {g.title} ({g.readMinutes} min)
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Horizontal Single-Row Pill Strip for Visible Guides */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 docs-scrollbar">
              {visibleGuides.map((guide) => {
                const selected = guide.id === currentGuide.id;
                const done = completedGuideIds.includes(guide.id);
                return (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => handleSelectGuide(guide.id)}
                    className={cn(
                      'inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer',
                      selected
                        ? 'bg-brand text-brand-foreground'
                        : 'bg-background/85 text-foreground hover:bg-background',
                    )}
                  >
                    {done && (
                      <CheckCircle2
                        className={cn('h-3.5 w-3.5', selected ? 'text-brand-foreground' : 'text-success')}
                        aria-hidden="true"
                      />
                    )}
                    <span>{guide.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Main Reading Column + Lightweight In-Page Jump Links */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_210px] lg:items-start">
          <article className="min-w-0 max-w-3xl space-y-10">
            <header id="guide-overview" className="scroll-mt-24 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted-foreground">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-medium text-brand">
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    {currentGuide.relatedChapter}
                  </span>
                  <span>{currentGuide.level}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {currentGuide.readMinutes} min read
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleGuideComplete(currentGuide.id)}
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

              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {currentGuide.title}
              </h2>
              <p className="text-[17px] leading-[1.75] text-foreground/90">
                {currentGuide.summary}
              </p>

              <div className="rounded-xl bg-surface p-4 text-sm leading-relaxed text-muted-foreground">
                <strong className="font-semibold text-foreground">When to reach for this: </strong>
                {currentGuide.whenToUse}
              </div>

              {(currentGuide.prerequisites || currentGuide.learningObjectives) && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {currentGuide.prerequisites && currentGuide.prerequisites.length > 0 && (
                    <div className="space-y-2 rounded-xl bg-surface/65 p-4">
                      <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Prerequisites
                      </h3>
                      <ul className="list-disc space-y-1.5 pl-4 text-sm text-prose">
                        {currentGuide.prerequisites.map((pre) => (
                          <li key={pre}>{pre}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {currentGuide.learningObjectives && currentGuide.learningObjectives.length > 0 && (
                    <div className="space-y-2 rounded-xl bg-surface/65 p-4">
                      <h3 className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                        Learning Objectives
                      </h3>
                      <ul className="list-disc space-y-1.5 pl-4 text-sm text-prose">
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

            {currentGuide.sections.map((section) => {
              const secId = `section-${slugifyHeading(section.heading)}`;
              return (
                <section key={section.heading} id={secId} className="scroll-mt-24 space-y-4">
                  <h3 className="font-display text-xl font-semibold tracking-tight text-foreground">
                    {section.heading}
                  </h3>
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

            {currentGuide.hasOsSelector && (
              <section id="guide-os-install" className="scroll-mt-24 space-y-6 rounded-2xl bg-surface/65 p-5 sm:p-6">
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
                    <div className="space-y-1.5 rounded-xl bg-background p-4">
                      <div className="font-mono text-[13px] font-semibold text-brand">
                        Start &amp; Configure
                      </div>
                      <p className="text-sm text-prose">{selectedOs.startCommand}</p>
                      <p className="text-[13px] text-muted-foreground">{selectedOs.configureNotes}</p>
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

            {currentGuide.troubleshooting && currentGuide.troubleshooting.length > 0 && (
              <section id="guide-troubleshooting" className="scroll-mt-24 space-y-3">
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

            {/* Quick Commands with One-Click Copy */}
            <section id="guide-quick-commands" className="scroll-mt-24 space-y-4 rounded-2xl bg-surface p-5 sm:p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Terminal className="h-4 w-4 text-brand" aria-hidden="true" />
                <span>Quick Commands</span>
              </div>
              <div className="space-y-3">
                {currentGuide.quickCommands.map((item) => {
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

            {/* Completion Checkpoint Question */}
            {currentGuide.checkpoint && (
              <section id="guide-checkpoint" className="scroll-mt-24 space-y-4 rounded-2xl bg-brand-subtle/45 p-6">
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
                              : 'bg-background hover:bg-surface',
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

            {/* Cross-links & Sequential Previous / Next Guide */}
            <div className="space-y-6 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={currentGuide.relatedLessonUrl}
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
                    <button
                      type="button"
                      onClick={() => handleSelectGuide(prevGuide.id)}
                      className="flex flex-col items-start gap-1 rounded-2xl bg-surface/65 p-4 text-left hover:bg-surface transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-muted-foreground">
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Previous guide
                      </span>
                      <span className="font-display text-sm font-bold text-foreground">
                        {prevGuide.title}
                      </span>
                    </button>
                  ) : (
                    <div />
                  )}

                  {nextGuide && (
                    <button
                      type="button"
                      onClick={() => handleSelectGuide(nextGuide.id)}
                      className="flex flex-col items-end gap-1 rounded-2xl bg-brand-subtle/45 p-4 text-right hover:bg-brand-subtle/75 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-brand">
                        Next guide
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-sm font-bold text-foreground">
                        {nextGuide.title}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </article>

          {/* Compact Single-Guide Jump Navigation */}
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
