import * as React from 'react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, PanelLeft } from 'lucide-react';
import { ChapterSidebar } from '@/components/navigation/ChapterSidebar';
import { MobileDocsDrawer } from '@/components/navigation/MobileDocsDrawer';
import { TableOfContents, type TocSection } from '@/components/navigation/TableOfContents';
import { getChapterTheme } from '@/lib/chapterThemes';

interface DocsLayoutProps {
  currentLessonId: string;
  chapterNumber: string;
  chapterTitle: string;
  lessonTitle: string;
  tocSections: TocSection[];
  keyConcepts: string[];
  children: React.ReactNode;
}

export function DocsLayout({
  currentLessonId,
  chapterNumber,
  chapterTitle,
  lessonTitle,
  tocSections,
  keyConcepts,
  children,
}: DocsLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [compactTocOpen, setCompactTocOpen] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);
  const chapterTheme = getChapterTheme(chapterNumber);

  useEffect(() => {
    setCompactTocOpen(false);
    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadingProgress(100);
        return;
      }
      setReadingProgress(Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))));
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, [currentLessonId]);

  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col overflow-x-clip"
      style={
        {
          '--chapter-accent': chapterTheme.accentVar,
          '--chapter-subtle': chapterTheme.subtleVar,
        } as React.CSSProperties
      }
    >
      {/* Sticky mobile documentation bar (single-line breadcrumb + icon-only sidebar toggle) */}
      <div className="sticky top-14 z-30 flex items-center gap-1.5 bg-background/95 px-4 py-1.5 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open lessons"
          className="inline-flex min-h-[44px] min-w-[44px] -ml-2 shrink-0 items-center justify-center rounded-md text-foreground hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <PanelLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <nav
          aria-label="Mobile Breadcrumb"
          className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden whitespace-nowrap text-xs text-muted-foreground"
        >
          <Link to="/docs" className="shrink-0 hover:text-foreground transition-colors">
            Docs
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="min-w-0 shrink-[5] truncate">
            {chapterTitle}
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="min-w-0 shrink-[1] truncate font-medium text-foreground">
            {lessonTitle}
          </span>
        </nav>
      </div>

      <div className="flex flex-1 min-w-0">
        {/* Left Sidebar (same background as page) */}
        <aside
          aria-label="Curriculum chapters"
          className="hidden w-76 shrink-0 lg:block"
        >
          <div className="sticky top-14 h-[calc(100vh-3.5rem)]">
            <ChapterSidebar currentLessonId={currentLessonId} />
          </div>
        </aside>

        {/* Center Content (~68ch comfortable reading column) */}
        <div className="min-w-0 flex-1 overflow-x-clip">
          <div className="mx-auto w-full max-w-[46rem] px-5 py-8 sm:px-8 lg:py-12">
            {/* Compact On-This-Page drawer for viewports below xl (1280px) */}
            {tocSections.length > 0 && (
              <div className="mb-6 xl:hidden">
                <button
                  type="button"
                  onClick={() => setCompactTocOpen((o) => !o)}
                  aria-expanded={compactTocOpen}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl bg-surface/80 px-4 py-2 text-xs font-semibold text-foreground hover:bg-surface transition-colors cursor-pointer"
                >
                  <span>On this page ({readingProgress}% read)</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                      compactTocOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {compactTocOpen && (
                  <div className="mt-2 rounded-xl bg-surface/60 px-2 py-1">
                    <TableOfContents
                      lessonId={currentLessonId}
                      chapterNumber={chapterNumber}
                      sections={tocSections}
                      keyConcepts={keyConcepts}
                      readingProgress={readingProgress}
                    />
                  </div>
                )}
              </div>
            )}
            {children}
          </div>
        </div>

        {/* Right Sidebar (same background as page) */}
        <aside
          aria-label="On this page"
          className="hidden w-68 shrink-0 xl:block"
        >
          <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto docs-scrollbar">
            <TableOfContents
              lessonId={currentLessonId}
              chapterNumber={chapterNumber}
              sections={tocSections}
              keyConcepts={keyConcepts}
              readingProgress={readingProgress}
            />
          </div>
        </aside>
      </div>

      <MobileDocsDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        currentLessonId={currentLessonId}
      />
    </div>
  );
}
