import { Link } from 'react-router-dom';
import { BookOpen, Compass, FolderGit2, Home } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle(
    'Page Not Found (404) | DockerLearn',
    'The requested DockerLearn page could not be found. Browse lessons, guided projects, or the CLI command reference.',
    { noIndex: true },
  );

  return (
    <PageContainer className="py-16 sm:py-24">
      <div className="mx-auto max-w-2xl space-y-6">
        <p className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
          404 · Route Not Found
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          That page does not exist in DockerLearn
        </h1>
        <p className="text-base leading-relaxed text-prose">
          The URL may have a typo or point to an archived path. Pick a section below to jump right
          back into learning Docker visually.
        </p>

        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
          <Link
            to="/docs"
            className="flex min-h-[52px] items-center gap-3 rounded-2xl bg-surface/65 p-4 text-sm font-semibold text-foreground hover:bg-surface hover:text-brand transition-colors"
          >
            <BookOpen className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>Browse 74 Visual Lessons</span>
          </Link>
          <Link
            to="/projects"
            className="flex min-h-[52px] items-center gap-3 rounded-2xl bg-surface/65 p-4 text-sm font-semibold text-foreground hover:bg-surface hover:text-brand transition-colors"
          >
            <FolderGit2 className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>Explore 8 Guided Projects</span>
          </Link>
          <Link
            to="/commands"
            className="flex min-h-[52px] items-center gap-3 rounded-2xl bg-surface/65 p-4 text-sm font-semibold text-foreground hover:bg-surface hover:text-brand transition-colors"
          >
            <Compass className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>Docker CLI Reference</span>
          </Link>
          <Link
            to="/"
            className="flex min-h-[52px] items-center gap-3 rounded-2xl bg-surface/65 p-4 text-sm font-semibold text-foreground hover:bg-surface hover:text-brand transition-colors"
          >
            <Home className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}
