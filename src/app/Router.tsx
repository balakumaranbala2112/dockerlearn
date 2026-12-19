import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { SmoothScrollProvider } from '@/components/motion/SmoothScrollProvider';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { WelcomePopup } from '@/components/onboarding/WelcomePopup';
import { CHAPTERS, getLessonUrl } from '@/data/curriculum/chapters';
import { HomePage } from '@/pages/Home/HomePage';
const DocumentationPage = lazy(() =>
  import('@/pages/Documentation/DocumentationPage').then((m) => ({
    default: m.DocumentationPage,
  }))
);
const RawLessonPage = lazy(() =>
  import('@/pages/Documentation/RawLessonPage').then((m) => ({
    default: m.RawLessonPage,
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
const ProjectDetailPage = lazy(() =>
  import('@/pages/Projects/ProjectDetailPage').then((m) => ({
    default: m.ProjectDetailPage,
  }))
);
const ProgressPage = lazy(() =>
  import('@/pages/Progress/ProgressPage').then((m) => ({ default: m.ProgressPage }))
);
const ChapterTestPage = lazy(() =>
  import('@/pages/Documentation/ChapterTestPage').then((m) => ({
    default: m.ChapterTestPage,
  }))
);
const ToolsHubPage = lazy(() =>
  import('@/pages/Tools/ToolsHubPage').then((m) => ({ default: m.ToolsHubPage }))
);
const VisualizerPage = lazy(() =>
  import('@/pages/Tools/VisualizerPage').then((m) => ({ default: m.VisualizerPage }))
);
const DockerfileBuilderPage = lazy(() =>
  import('@/pages/Tools/DockerfileBuilderPage').then((m) => ({
    default: m.DockerfileBuilderPage,
  }))
);
const TerminalPage = lazy(() =>
  import('@/pages/Tools/TerminalPage').then((m) => ({ default: m.TerminalPage }))
);
const CacheSimulatorPage = lazy(() =>
  import('@/pages/Tools/CacheSimulatorPage').then((m) => ({
    default: m.CacheSimulatorPage,
  }))
);
const VisualBuildersPage = lazy(() =>
  import('@/pages/Tools/VisualBuildersPage').then((m) => ({
    default: m.VisualBuildersPage,
  }))
);
const ChallengesPage = lazy(() =>
  import('@/pages/Challenges/ChallengesPage').then((m) => ({
    default: m.ChallengesPage,
  }))
);
const GlossaryPage = lazy(() =>
  import('@/pages/Glossary/GlossaryPage').then((m) => ({ default: m.GlossaryPage }))
);
const CheatSheetPage = lazy(() =>
  import('@/pages/CheatSheet/CheatSheetPage').then((m) => ({
    default: m.CheatSheetPage,
  }))
);
const FieldGuidesPage = lazy(() =>
  import('@/pages/Guides/FieldGuidesPage').then((m) => ({
    default: m.FieldGuidesPage,
  }))
);
const FieldGuideDetailPage = lazy(() =>
  import('@/pages/Guides/FieldGuideDetailPage').then((m) => ({
    default: m.FieldGuideDetailPage,
  }))
);
const LoginPage = lazy(() =>
  import('@/pages/Auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/Auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/Auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/Auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const ProfilePage = lazy(() =>
  import('@/pages/Profile/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="mx-auto min-h-[85vh] w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading page">
      <div className="space-y-4">
        <div className="h-6 w-44 animate-pulse rounded bg-secondary" />
        <div className="h-10 w-full max-w-xs animate-pulse rounded bg-secondary" />
        <div className="h-64 w-full animate-pulse rounded-lg bg-secondary" />
      </div>
    </div>
  );
}

function AppShellRoutes() {
  const location = useLocation();
  const defaultLessonUrl = getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug);
  const transitionKey =
    location.pathname === '/docs' || location.pathname.startsWith('/docs/')
      ? '/docs'
      : location.pathname;

  return (
    <SmoothScrollProvider>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-brand-foreground focus:shadow-lg"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
          <ErrorBoundary>
            <Suspense fallback={<RouteLoadingFallback />}>
              <PageTransition routeKey={transitionKey}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/docs" element={<Navigate to={defaultLessonUrl} replace />} />
                  <Route path="/docs/:chapterSlug" element={<DocumentationPage />} />
                  <Route path="/docs/:chapterSlug/:lessonSlug/raw" element={<RawLessonPage />} />
                  <Route path="/docs/:chapterSlug/:lessonSlug" element={<DocumentationPage />} />
                  <Route path="/quiz/:chapterSlug" element={<ChapterTestPage />} />
                  <Route path="/architecture" element={<ArchitectureLabPage />} />
                  <Route path="/tools" element={<ToolsHubPage />} />
                  <Route path="/tools/visualizer" element={<VisualizerPage />} />
                  <Route path="/tools/dockerfile-builder" element={<DockerfileBuilderPage />} />
                  <Route path="/tools/terminal" element={<TerminalPage />} />
                  <Route path="/tools/cache-simulator" element={<CacheSimulatorPage />} />
                  <Route path="/tools/builders" element={<VisualBuildersPage />} />
                  <Route path="/challenges" element={<ChallengesPage />} />
                  <Route path="/guides" element={<FieldGuidesPage />} />
                  <Route path="/guides/:guideId" element={<FieldGuideDetailPage />} />
                  <Route path="/glossary" element={<GlossaryPage />} />
                  <Route path="/cheatsheet" element={<CheatSheetPage />} />
                  <Route path="/cheat-sheet" element={<Navigate to="/cheatsheet" replace />} />
                  <Route path="/commands" element={<CommandReferencePage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:projectSlug" element={<ProjectDetailPage />} />
                  <Route path="/progress" element={<ProgressPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/u/:username" element={<ProfilePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </PageTransition>
            </Suspense>
          </ErrorBoundary>
        </main>
        <Footer />
        <WelcomePopup />
      </div>
    </SmoothScrollProvider>
  );
}

export function AppRouter() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppShellRoutes />
      </BrowserRouter>
    </MotionConfig>
  );
}
