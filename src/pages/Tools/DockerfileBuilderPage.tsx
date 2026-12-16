import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { DockerfileBuilderWidget } from '@/components/tools/DockerfileBuilderWidget';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function DockerfileBuilderPage() {
  useDocumentTitle('Dockerfile Builder | DockerLearn');

  return (
    <PageContainer>
      <div className="mb-6 space-y-2 border-b border-border pb-6">
        <Link
          to="/tools"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Interactive Tools
        </Link>
        <div>
          <Badge variant="brand" className="font-mono">
            Production Generator
          </Badge>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Dockerfile, .dockerignore &amp; Compose Builder
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Configure any of the 7 <code className="font-mono">docker init</code> stacks, inspect
          every generated instruction line by line, and compare a naive setup against an optimized
          multi-stage production build.
        </p>
      </div>

      <DockerfileBuilderWidget />
    </PageContainer>
  );
}
