import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  HardDrive,
  Layers,
  Network,
  Server,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  FIELD_GUIDES,
  GUIDE_CATEGORIES,
  getGuideCategory,
  getGuideUrl,
  type GuideCategory,
} from '@/data/guides/fieldGuides';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';
import { cn } from '@/lib/utils';

const CATEGORY_ICONS: Record<GuideCategory, typeof Terminal> = {
  Installation: Terminal,
  Networking: Network,
  Storage: HardDrive,
  Security: ShieldCheck,
  'Docker Compose': Layers,
  Production: Server,
  Troubleshooting: Wrench,
};

export function FieldGuidesPage() {
  useDocumentTitle(
    'Docker Setup & Field Guides | DockerLearn',
    'Browse practical Docker setup guides, networking debugging playbooks, volume backup walkthroughs, security practices, and production guides.',
    {
      canonicalPath: '/guides',
      jsonLd: buildPageResourceJsonLd({
        name: 'Docker Setup & Field Guides',
        description:
          'Card directory of practical installation, networking, storage, security, Compose, troubleshooting, and production Docker guides.',
        path: '/guides',
        resourceType: 'HowTo Guide Collection',
      }),
    },
  );

  const [searchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState<'All' | GuideCategory>('All');
  const completedGuideIds = useLearningStore((s) => s.completedGuideIds);

  const legacyGuideParam = searchParams.get('guide');
  if (legacyGuideParam && FIELD_GUIDES.some((g) => g.id === legacyGuideParam)) {
    return <Navigate to={getGuideUrl(legacyGuideParam)} replace />;
  }

  const visibleGuides =
    activeCategory === 'All'
      ? FIELD_GUIDES
      : FIELD_GUIDES.filter((g) => getGuideCategory(g.id) === activeCategory);

  return (
    <PageContainer className="py-12 sm:py-16">
      <div className="mx-auto max-w-6xl space-y-10">
        {/* Clean Landing Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
              Docker Field Guides
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Operational playbooks and setup walkthroughs
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Choose a focused guide below for OS setup, daemon errors, container networking,
              volume backups, Compose workflows, and EC2 rollouts.
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-surface px-4 py-3 text-sm font-medium text-foreground">
            <BookOpen className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>
              <strong className="font-mono text-brand">{completedGuideIds.length}</strong> /{' '}
              {FIELD_GUIDES.length} completed
            </span>
          </div>
        </header>

        {/* Category Filter Bar */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filter guides by category"
        >
          {(['All', ...GUIDE_CATEGORIES] as const).map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  'min-h-[38px] rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-foreground text-background'
                    : 'bg-surface text-muted-foreground hover:text-foreground',
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Playground-Style Card Grid */}
        <section aria-label="Available field guides">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleGuides.map((guide) => {
              const category = getGuideCategory(guide.id);
              const Icon = CATEGORY_ICONS[category] ?? BookOpen;
              const isDone = completedGuideIds.includes(guide.id);

              return (
                <Link
                  key={guide.id}
                  to={getGuideUrl(guide.id)}
                  className="group flex flex-col justify-between rounded-2xl bg-surface/65 p-6 transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-brand">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{category}</span>
                      </span>

                      {isDone ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Read
                        </span>
                      ) : (
                        <span className="rounded bg-background px-2 py-0.5 font-mono text-[12.5px] font-medium text-muted-foreground">
                          {guide.level}
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-brand">
                      {guide.title}
                    </h2>

                    <p className="line-clamp-2 text-sm leading-relaxed text-prose">
                      {guide.summary}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 pt-1">
                    <span className="inline-flex items-center gap-1 font-mono text-[12.5px] text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {guide.readMinutes} min read
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                      <span>Open Guide</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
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
