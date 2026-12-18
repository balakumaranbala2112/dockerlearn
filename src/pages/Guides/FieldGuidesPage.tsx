import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, ShieldCheck, Terminal, Wrench } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { CodeBlock } from '@/components/documentation/CodeBlock';
import { FIELD_GUIDES, type GuideLevel } from '@/data/guides/fieldGuides';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

const LEVELS: ('All' | GuideLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced', 'Production'];

export function FieldGuidesPage() {
  useDocumentTitle('Operational Field Guides | DockerLearn');
  const [activeLevel, setActiveLevel] = useState<'All' | GuideLevel>('All');
  const [activeGuideId, setActiveGuideId] = useState<string>(FIELD_GUIDES[0].id);

  const visibleGuides =
    activeLevel === 'All'
      ? FIELD_GUIDES
      : FIELD_GUIDES.filter((guide) => guide.level === activeLevel);

  const currentGuide =
    visibleGuides.find((guide) => guide.id === activeGuideId) ?? visibleGuides[0] ?? FIELD_GUIDES[0];

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mb-10 max-w-3xl space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand" className="font-mono">
            Operational Playbooks
          </Badge>
          <span className="text-[13px] text-muted-foreground">
            6 focused guides covering tooling, debugging, multi-arch, BuildKit, Compose, and security
          </span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Docker Field Guides
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          Practical engineering guides that complement the 9 core chapters: local runtime choices,
          container exit code diagnostics, BuildKit secret mounts, multi-platform images, and
          production hardening patterns.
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
                  setActiveGuideId(nextList[0].id);
                }
              }}
              className={cn(
                'min-h-[38px] rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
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

      <div className="grid gap-10 lg:grid-cols-[290px_minmax(0,1fr)] lg:items-start">
        {/* Guide Selector Rail */}
        <aside className="space-y-2 lg:sticky lg:top-24" aria-label="Field guide topics">
          {visibleGuides.map((guide) => {
            const selected = guide.id === currentGuide.id;
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => setActiveGuideId(guide.id)}
                className={cn(
                  'w-full rounded-xl p-4 text-left transition-colors',
                  selected
                    ? 'bg-surface-elevated text-foreground ring-1 ring-border/70'
                    : 'bg-transparent text-muted-foreground hover:bg-surface hover:text-foreground'
                )}
              >
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-mono text-brand">{guide.level}</span>
                  <span>{guide.readMinutes} min read</span>
                </div>
                <div className="mt-1.5 font-display text-base font-semibold leading-snug text-foreground">
                  {guide.title}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active Guide Content */}
        <article className="max-w-3xl space-y-10">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-brand">
                <Compass className="h-4 w-4" />
                {currentGuide.relatedChapter}
              </span>
              <span>{currentGuide.level}</span>
              <span>{currentGuide.readMinutes} min read</span>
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
          </header>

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

              {section.note && (
                <div className="flex items-start gap-3 rounded-xl bg-surface p-4 text-sm leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <span>{section.note}</span>
                </div>
              )}
            </section>
          ))}

          {/* Quick Command Cheat Sheet for this Guide */}
          <section className="space-y-4 rounded-xl bg-surface p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Terminal className="h-4 w-4 text-brand" />
              <span>Quick Commands</span>
            </div>
            <div className="space-y-3">
              {currentGuide.quickCommands.map((item) => (
                <div
                  key={item.cmd}
                  className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <code className="rounded bg-background px-2.5 py-1 font-mono text-[13px] text-foreground">
                    {item.cmd}
                  </code>
                  <span className="text-sm text-muted-foreground">{item.purpose}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Cross-links */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to={currentGuide.relatedLessonUrl}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              <BookOpen className="h-4 w-4" />
              <span>Read related core lesson</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/tools/terminal"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <Wrench className="h-4 w-4 text-brand" />
              <span>Practice in Terminal Simulator</span>
            </Link>
          </div>
        </article>
      </div>
    </PageContainer>
  );
}
