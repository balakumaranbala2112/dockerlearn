import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FlowDiagramCanvas } from '@/components/diagrams/engine/FlowDiagramCanvas';
import { ContainerVsVmDiagram } from '@/diagrams/chapter-01/ContainerVsVmDiagram';
import { ImageLayersDiagram } from '@/diagrams/chapter-03/ImageLayersDiagram';
import { PortMappingDiagram } from '@/diagrams/custom/PortMappingDiagram';
import { BridgeDnsDiagram } from '@/diagrams/custom/BridgeDnsDiagram';
import { StorageMountsDiagram } from '@/diagrams/custom/StorageMountsDiagram';
import { ComposeStartupDiagram } from '@/diagrams/custom/ComposeStartupDiagram';
import { MultiStageBuildDiagram } from '@/diagrams/custom/MultiStageBuildDiagram';
import {
  ARCHITECTURE_DIAGRAMS,
  CUSTOM_ILLUSTRATED_DIAGRAMS,
  LAB_FEATURED_DIAGRAMS,
  getDiagramById,
} from '@/diagrams/registry';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

type LabFilter = 'featured' | 'illustrated' | 'all';

export function ArchitectureLabPage() {
  useDocumentTitle('Visual Architecture Lab | DockerLearn');
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<LabFilter>('featured');
  const activeId = searchParams.get('diagram') ?? LAB_FEATURED_DIAGRAMS[0].id;
  const activeDiagram = getDiagramById(activeId) ?? LAB_FEATURED_DIAGRAMS[0];

  const visibleDiagrams = useMemo(() => {
    if (filter === 'illustrated') return CUSTOM_ILLUSTRATED_DIAGRAMS;
    if (filter === 'all') return ARCHITECTURE_DIAGRAMS;
    return LAB_FEATURED_DIAGRAMS;
  }, [filter]);

  const handleSelectDiagram = (id: string) => {
    setSearchParams({ diagram: id });
  };

  return (
    <PageContainer>
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border pb-6 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <Badge variant="brand" className="font-mono text-xs">
            Visual Architecture Lab · {ARCHITECTURE_DIAGRAMS.length} Interactive Diagrams
          </Badge>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Interactive Docker Architecture Explorer
          </h1>
          <p className="max-w-2xl text-sm text-prose">
            Explore auto-laid-out execution flows, animated packet journeys, and illustrated
            internal comparisons across every chapter.
          </p>
        </div>

        <Button asChild variant="outline" size="sm">
          <Link to={activeDiagram.lessonUrl}>
            <BookOpen className="h-3.5 w-3.5" />
            Read Lesson
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'featured', label: `Featured (${LAB_FEATURED_DIAGRAMS.length})` },
            { id: 'illustrated', label: `Custom Illustrated (${CUSTOM_ILLUSTRATED_DIAGRAMS.length})` },
            { id: 'all', label: `All Curriculum (${ARCHITECTURE_DIAGRAMS.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cn(
              'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              filter === tab.id
                ? 'border-brand bg-brand-subtle text-brand font-semibold'
                : 'border-border bg-surface text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Diagram Selector Strip */}
      <div className="mb-6 grid max-h-72 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3 docs-scrollbar">
        {visibleDiagrams.map((diagram) => {
          const isSelected = diagram.id === activeDiagram.id;
          return (
            <button
              key={diagram.id}
              type="button"
              onClick={() => handleSelectDiagram(diagram.id)}
              className={cn(
                'flex flex-col rounded-lg border p-3.5 text-left transition-colors cursor-pointer',
                isSelected
                  ? 'border-brand bg-brand-subtle/35 ring-1 ring-brand/30'
                  : 'border-border bg-card hover:border-foreground/25'
              )}
            >
              <span className="font-mono text-xs font-medium text-brand">
                {diagram.chapterLabel}
              </span>
              <span className="mt-0.5 text-sm font-semibold text-foreground">
                {diagram.title}
              </span>
              <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {diagram.summary}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Diagram Explanation Banner */}
      <Card className="mb-5">
        <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-brand">
                {activeDiagram.chapterLabel}
              </span>
              <span className="text-muted-foreground">·</span>
              <h2 className="font-display text-base font-bold text-foreground">
                {activeDiagram.title}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-prose">{activeDiagram.explanation}</p>
          </div>
        </CardContent>
      </Card>

      {/* Active Diagram Canvas */}
      {activeDiagram.kind === 'flow' ? (
        <FlowDiagramCanvas definition={activeDiagram} height={540} compact={false} />
      ) : activeDiagram.id === 'container-vs-vm' ? (
        <ContainerVsVmDiagram />
      ) : activeDiagram.id === 'docker-image-layers' ? (
        <ImageLayersDiagram />
      ) : activeDiagram.id === 'port-mapping' ? (
        <PortMappingDiagram />
      ) : activeDiagram.id === 'bridge-dns' ? (
        <BridgeDnsDiagram />
      ) : activeDiagram.id === 'storage-mounts' ? (
        <StorageMountsDiagram />
      ) : activeDiagram.id === 'compose-startup' ? (
        <ComposeStartupDiagram />
      ) : activeDiagram.id === 'multi-stage-build' ? (
        <MultiStageBuildDiagram />
      ) : null}
    </PageContainer>
  );
}
