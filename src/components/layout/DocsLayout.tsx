import * as React from 'react';
import { useState, useEffect } from 'react';
import { PanelLeft } from 'lucide-react';
import { ChapterSidebar } from '@/components/navigation/ChapterSidebar';
import { MobileDocsDrawer } from '@/components/navigation/MobileDocsDrawer';
import { TableOfContents, type TocSection } from '@/components/navigation/TableOfContents';

interface DocsLayoutProps {
  currentLessonId: string;
  chapterTitle: string;
  lessonTitle: string;
  tocSections: TocSection[];
  keyConcepts: string[];
  children: React.ReactNode;
}

export function DocsLayout({
  currentLessonId,
  chapterTitle,
  lessonTitle,
  tocSections,
  keyConcepts,
  children,
}: DocsLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);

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
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
      {/* Mobile documentation bar */}
      <div className="sticky top-14 z-30 flex items-center justify-between border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur-sm lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-accent cursor-pointer"
        >
          <PanelLeft className="h-3.5 w-3.5" />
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
        <aside className="hidden w-72 shrink-0 border-r border-border bg-surface/40 lg:block">
          <div className="sticky top-14 h-[calc(100vh-3.5rem)]">
            <ChapterSidebar currentLessonId={currentLessonId} />
          </div>
        </aside>

        {/* Center Content */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8 lg:py-10">{children}</div>
        </main>

        {/* Right Sidebar */}
        <aside className="hidden w-64 shrink-0 border-l border-border xl:block">
          <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto docs-scrollbar">
            <TableOfContents
              lessonId={currentLessonId}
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
