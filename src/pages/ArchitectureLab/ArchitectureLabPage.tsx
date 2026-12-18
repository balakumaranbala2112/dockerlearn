import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { IllustratedSpecCanvas } from '@/components/illustrations/IllustratedSpecCanvas';
import { CUSTOM_ILLUSTRATION_COMPONENTS } from '@/components/illustrations/diagrams';
import {
  ARCHITECTURE_DIAGRAMS,
  CUSTOM_ILLUSTRATED_DIAGRAMS,
  getDiagramById,
} from '@/diagrams/registry';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';
import { cn } from '@/lib/utils';

type LabFilter = 'featured' | 'illustrated' | 'all';

const CHAPTER_FILTERS = ['all', '01', '02', '03', '04', '05', '06', '07', '08', '09'] as const;

const FEATURED_LAB_IDS = [
  'docker-architecture',
  'docker-image-layers',
  'container-vs-vm',
  'image-build-process',
  'docker-hub-workflow',
  'container-lifecycle-cycle',
  'container-isolation',
  'port-mapping',
  'bridge-dns',
  'docker-networking',
  'storage-mounts',
  'multi-stage-build',
  'compose-startup',
  'healthcheck-lifecycle',
  'docker-security',
  'cicd-docker-pipeline',
];

export function ArchitectureLabPage() {
  useDocumentTitle(
    'Visual Architecture Lab | DockerLearn',
    'Explore 16 interactive 2D Docker architecture diagrams covering Engine internals, OverlayFS layers, networking, volumes, Compose, and CI/CD.',
    {
      canonicalPath: '/architecture',
      jsonLd: buildPageResourceJsonLd({
        name: 'Visual Architecture Lab',
        description:
          'Explore 16 interactive 2D Docker architecture diagrams covering Engine internals, OverlayFS layers, networking, volumes, Compose, and CI/CD.',
        path: '/architecture',
        resourceType: 'Interactive Architecture Lab',
      }),
    },
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<LabFilter>('featured');
  const [chapterFilter, setChapterFilter] = useState<(typeof CHAPTER_FILTERS)[number]>('all');

  const featuredDiagrams = useMemo(
    () =>
      FEATURED_LAB_IDS.map((id) => getDiagramById(id)).filter(
        (d): d is NonNullable<typeof d> => Boolean(d)
      ),
    []
  );

  const activeId = searchParams.get('diagram') ?? featuredDiagrams[0]?.id ?? 'docker-architecture';
  const activeDiagram = getDiagramById(activeId) ?? featuredDiagrams[0] ?? ARCHITECTURE_DIAGRAMS[0];

  const visibleDiagrams = useMemo(() => {
    const base =
      filter === 'illustrated'
        ? CUSTOM_ILLUSTRATED_DIAGRAMS
        : filter === 'all'
          ? ARCHITECTURE_DIAGRAMS
          : featuredDiagrams;
    if (chapterFilter === 'all') return base;
    return ARCHITECTURE_DIAGRAMS.filter((d) =>
      d.chapterLabel.includes(`Chapter ${chapterFilter}`)
    );
  }, [chapterFilter, featuredDiagrams, filter]);

  const handleSelectDiagram = (id: string) => {
    setSearchParams({ diagram: id });
  };

  const CustomComponent = CUSTOM_ILLUSTRATION_COMPONENTS[activeDiagram.id];

  return (
    <PageContainer className="py-14 lg:py-20">
      <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
            Visual Architecture Lab · {ARCHITECTURE_DIAGRAMS.length} Diagrams
          </p>
          <h1 className="type-h1 text-foreground">
            Interactive Docker Architecture Explorer
          </h1>
          <p className="lesson-prose text-prose">
            Inspect container runtimes, Copy-on-Write image layers, bridge DNS resolution,
            storage tiers, and CI/CD pipelines through interactive horizontal illustrations.
          </p>
        </div>

        <Link
          to={activeDiagram.lessonUrl}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-surface px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
        >
          <BookOpen className="h-4 w-4 text-brand" />
          <span>Read Matching Lesson</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Filter Pills (No Borders) */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'featured', label: `Core Architectures (${featuredDiagrams.length})` },
            { id: 'illustrated', label: `Interactive Specials (${CUSTOM_ILLUSTRATED_DIAGRAMS.length})` },
            { id: 'all', label: `All Curriculum (${ARCHITECTURE_DIAGRAMS.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setFilter(tab.id);
              setChapterFilter('all');
            }}
            className={cn(
              'min-h-[40px] rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer',
              chapterFilter === 'all' && filter === tab.id
                ? 'bg-brand text-brand-foreground'
                : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Chapter Filter Pills */}
      <div className="mb-6 flex flex-wrap items-center gap-1.5" aria-label="Filter diagrams by chapter">
        {CHAPTER_FILTERS.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setChapterFilter(ch)}
            className={cn(
              'min-h-[34px] rounded-full px-3 py-1 font-mono text-[13px] font-medium transition-colors cursor-pointer',
              chapterFilter === ch
                ? 'bg-foreground text-background'
                : 'bg-surface/80 text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            {ch === 'all' ? 'All Chapters' : `Ch ${ch}`}
          </button>
        ))}
      </div>

      {/* Tonal Diagram Selector Grid */}
      <div className="mb-10 grid max-h-72 grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3 docs-scrollbar">
        {visibleDiagrams.map((diagram) => {
          const isSelected = diagram.id === activeDiagram.id;
          return (
            <button
              key={diagram.id}
              type="button"
              onClick={() => handleSelectDiagram(diagram.id)}
              className={cn(
                'flex flex-col rounded-2xl p-4 text-left transition-colors cursor-pointer',
                isSelected
                  ? 'bg-brand-subtle ring-2 ring-brand/40'
                  : 'bg-surface hover:bg-accent'
              )}
            >
              <span className="font-mono text-xs font-semibold text-brand">
                {diagram.chapterLabel}
              </span>
              <span className="mt-1 font-display text-base font-bold text-foreground">
                {diagram.title}
              </span>
              <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {diagram.summary}
              </span>
            </button>
          );
        })}
      </div>

      {/* Frameless Active Diagram Canvas + Caption */}
      <section aria-label={activeDiagram.title} className="rounded-3xl bg-surface/60 p-6 sm:p-8 lg:p-10">
        <div className="mb-6 max-w-3xl space-y-1.5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
            {activeDiagram.chapterLabel}
          </span>
          <h2 className="type-h2 text-foreground">{activeDiagram.title}</h2>
          <p className="text-sm leading-relaxed text-prose">{activeDiagram.explanation}</p>
        </div>

        {CustomComponent ? (
          <CustomComponent />
        ) : activeDiagram.kind === 'flow' ? (
          <IllustratedSpecCanvas definition={activeDiagram} />
        ) : null}
      </section>
    </PageContainer>
  );
}
