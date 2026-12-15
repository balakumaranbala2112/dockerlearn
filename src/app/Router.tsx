import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { CHAPTERS, getLessonUrl } from '@/data/curriculum/chapters';

const HomePage = lazy(() =>
  import('@/pages/Home/HomePage').then((m) => ({ default: m.HomePage }))
);
const DocumentationPage = lazy(() =>
  import('@/pages/Documentation/DocumentationPage').then((m) => ({
    default: m.DocumentationPage,
  }))
);
const ArchitectureLabPage = lazy(() =>
  import('@/pages/ArchitectureLab/ArchitectureLabPage').then((m) => ({
    default: m.ArchitectureLabPage,
  }))
);
const CommandReferencePage = lazy(() =>
  import('@/pages/CommandReference/CommandReferencePage').then((m) => ({
    default: m.CommandReferencePage,
  }))
);
const ProjectsPage = lazy(() =>
  import('@/pages/Projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const ProgressPage = lazy(() =>
  import('@/pages/Progress/ProgressPage').then((m) => ({ default: m.ProgressPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
      <div className="space-y-4">
        <div className="h-6 w-44 animate-pulse rounded bg-secondary" />
        <div className="h-10 w-80 animate-pulse rounded bg-secondary" />
        <div className="h-48 w-full animate-pulse rounded-lg bg-secondary" />
      </div>
    </div>
  );
}

export function AppRouter() {
  const defaultLessonUrl = getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug);

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-background text-foreground">
          <Navbar />
          <div className="flex flex-1 flex-col">
            <ErrorBoundary>
              <Suspense fallback={<RouteLoadingFallback />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/docs" element={<Navigate to={defaultLessonUrl} replace />} />
                  <Route path="/docs/:chapterSlug" element={<DocumentationPage />} />
                  <Route path="/docs/:chapterSlug/:lessonSlug" element={<DocumentationPage />} />
                  <Route path="/architecture" element={<ArchitectureLabPage />} />
                  <Route path="/commands" element={<CommandReferencePage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/progress" element={<ProgressPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </MotionConfig>
  );
}
