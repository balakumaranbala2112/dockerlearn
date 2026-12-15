import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FlowDiagramCanvas } from '@/components/diagrams/engine/FlowDiagramCanvas';
import { ContainerVsVmDiagram } from '@/diagrams/chapter-01/ContainerVsVmDiagram';
import { ImageLayersDiagram } from '@/diagrams/chapter-03/ImageLayersDiagram';
import { ARCHITECTURE_DIAGRAMS, getDiagramById } from '@/diagrams/registry';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

export function ArchitectureLabPage() {
  useDocumentTitle('Visual Architecture Lab | DockerLearn');
  const [searchParams, setSearchParams] = useSearchParams();
  const activeId = searchParams.get('diagram') ?? ARCHITECTURE_DIAGRAMS[0].id;
  const activeDiagram = getDiagramById(activeId) ?? ARCHITECTURE_DIAGRAMS[0];

  const handleSelectDiagram = (id: string) => {
    setSearchParams({ diagram: id });
  };

  return (
    <PageContainer>
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border pb-6 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <Badge variant="brand" className="font-mono">
            Visual Architecture Lab
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Interactive Docker Architecture Explorer
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Click components, pan and zoom canvases, or step through execution flows to understand
            how Docker operates internally.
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

      {/* Diagram Selector Strip */}
      <div className="mb-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {ARCHITECTURE_DIAGRAMS.map((diagram) => {
          const isSelected = diagram.id === activeDiagram.id;
          return (
            <button
              key={diagram.id}
              type="button"
              onClick={() => handleSelectDiagram(diagram.id)}
              className={cn(
                'flex flex-col rounded-lg border p-3 text-left transition-colors cursor-pointer',
                isSelected
                  ? 'border-brand bg-brand-subtle/35 ring-1 ring-brand/30'
                  : 'border-border bg-card hover:border-foreground/25'
              )}
            >
              <span className="font-mono text-[10px] font-medium text-brand">
                {diagram.chapterLabel}
              </span>
              <span className="mt-0.5 text-xs font-semibold text-foreground">
                {diagram.title}
              </span>
              <span className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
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
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-brand">
                {activeDiagram.chapterLabel}
              </span>
              <span className="text-muted-foreground">·</span>
              <h2 className="text-sm font-semibold text-foreground">{activeDiagram.title}</h2>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {activeDiagram.explanation}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Active Diagram Canvas */}
      {activeDiagram.kind === 'flow' ? (
        <FlowDiagramCanvas definition={activeDiagram} height={560} compact={false} />
      ) : activeDiagram.id === 'container-vs-vm' ? (
        <ContainerVsVmDiagram />
      ) : activeDiagram.id === 'docker-image-layers' ? (
        <ImageLayersDiagram />
      ) : null}
    </PageContainer>
  );
}
