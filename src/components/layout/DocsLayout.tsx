import * as React from 'react';
import { useState, useEffect } from 'react';
import { PanelLeft } from 'lucide-react';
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
  const [readingProgress, setReadingProgress] = useState(0);
  const chapterTheme = getChapterTheme(chapterNumber);

  useEffect(() => {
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
      className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col"
      style={
        {
          '--chapter-accent': chapterTheme.accentVar,
          '--chapter-subtle': chapterTheme.subtleVar,
        } as React.CSSProperties
      }
    >
      {/* Mobile documentation bar */}
      <div className="sticky top-14 z-30 flex items-center justify-between border-b border-border bg-background/95 px-4 py-2 backdrop-blur-sm lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open curriculum navigation drawer"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-accent cursor-pointer"
        >
          <PanelLeft className="h-4 w-4" />
          <span>Curriculum</span>
        </button>
        <div className="min-w-0 truncate pl-3 text-xs text-muted-foreground">
          <span>{chapterTitle}</span>
          <span className="mx-1.5">/</span>
          <span className="font-medium text-foreground">{lessonTitle}</span>
        </div>
      </div>

      <div className="flex flex-1">
        {/* Left Sidebar */}
        <aside
          aria-label="Curriculum chapters"
          className="hidden w-76 shrink-0 border-r border-border bg-surface/50 lg:block"
        >
          <div className="sticky top-14 h-[calc(100vh-3.5rem)]">
            <ChapterSidebar currentLessonId={currentLessonId} />
          </div>
        </aside>

        {/* Center Content (~68-72ch comfortable reading column) */}
        <div className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[46rem] px-5 py-8 sm:px-8 lg:py-10">
            {children}
          </div>
        </div>

        {/* Right Sidebar */}
        <aside
          aria-label="On this page"
          className="hidden w-68 shrink-0 border-l border-border bg-surface/25 xl:block"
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
