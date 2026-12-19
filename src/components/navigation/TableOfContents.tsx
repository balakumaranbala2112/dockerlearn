import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Bookmark, CheckCircle2, Circle } from 'lucide-react';
import { ReadingProgress } from '@/components/documentation/ReadingProgress';
import { useLearningStore } from '@/stores/useLearningStore';
import { TOTAL_LESSONS } from '@/data/curriculum/chapters';
import { getChapterTheme } from '@/lib/chapterThemes';
import { cn } from '@/lib/utils';

export interface TocSection {
  id: string;
  label: string;
}

interface TableOfContentsProps {
  lessonId: string;
  chapterNumber: string;
  sections: TocSection[];
  keyConcepts: string[];
  readingProgress: number;
}

function useActiveHeading(sections: TocSection[], lessonId: string): [string, (id: string) => void] {
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? '');
  const visibleMapRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    setActiveId(sections[0]?.id ?? '');
    visibleMapRef.current = {};
    if (sections.length === 0) return;

    let io: IntersectionObserver | null = null;
    let mo: MutationObserver | null = null;
    let attached = false;

    const pickTopMostVisible = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        const lastSection = sections[sections.length - 1];
        if (lastSection && document.getElementById(lastSection.id)) {
          setActiveId(lastSection.id);
          return;
        }
      }

      const firstVisible = sections.find((s) => visibleMapRef.current[s.id]);
      if (firstVisible) {
        setActiveId(firstVisible.id);
        return;
      }

      // Fallback to last heading that scrolled above the reading line (100px below viewport top)
      let passedId = sections[0].id;
      for (const sec of sections) {
        const el = document.getElementById(sec.id);
        if (el && el.getBoundingClientRect().top <= 124) {
          passedId = sec.id;
        }
      }
      setActiveId(passedId);
    };

    const attachObserver = () => {
      const elements = sections
        .map((s) => document.getElementById(s.id))
        .filter((el): el is HTMLElement => Boolean(el));

      if (elements.length === 0) return false;

      if (io) io.disconnect();
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            visibleMapRef.current[entry.target.id] = entry.isIntersecting;
          }
          pickTopMostVisible();
        },
        {
          rootMargin: '-92px 0px -62% 0px',
          threshold: [0, 0.25, 1],
        },
      );

      for (const el of elements) {
        io.observe(el);
      }
      attached = true;
      pickTopMostVisible();
      return true;
    };

    if (!attachObserver()) {
      const articleRoot = document.querySelector('main') ?? document.body;
      mo = new MutationObserver(() => {
        if (!attached && attachObserver()) {
          mo?.disconnect();
          mo = null;
        }
      });
      mo.observe(articleRoot, { childList: true, subtree: true });
    }

    const onScroll = () => {
      pickTopMostVisible();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (io) io.disconnect();
      if (mo) mo.disconnect();
    };
  }, [sections, lessonId]);

  return [activeId, setActiveId];
}

export function TableOfContents({
  lessonId,
  chapterNumber,
  sections,
  keyConcepts,
  readingProgress,
}: TableOfContentsProps) {
  const prefersReduced = useReducedMotion();
  const {
    completedLessonIds,
    bookmarkedLessonIds,
    toggleLessonComplete,
    toggleBookmark,
  } = useLearningStore();

  const [activeId, setActiveId] = useActiveHeading(sections, lessonId);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    const activeLink = linkRefs.current[activeId];
    if (!activeLink) return;
    const aside = activeLink.closest('[data-toc-scroll-container]');
    if (!aside) return;
    const linkRect = activeLink.getBoundingClientRect();
    const asideRect = aside.getBoundingClientRect();
    if (linkRect.top < asideRect.top + 16 || linkRect.bottom > asideRect.bottom - 16) {
      activeLink.scrollIntoView({ block: 'nearest' });
    }
  }, [activeId]);

  const isCompleted = completedLessonIds.includes(lessonId);
  const isBookmarked = bookmarkedLessonIds.includes(lessonId);
  const overallPercent = Math.round((completedLessonIds.length / TOTAL_LESSONS) * 100);
  const chapterTheme = getChapterTheme(chapterNumber);

  const handleTocClick = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    e.preventDefault();
    setActiveId(sectionId);
    target.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
    window.history.replaceState(null, '', `#${sectionId}`);
  };

  return (
    <div className="space-y-6 px-4 py-6 text-[13px]" data-toc-scroll-container>
      <ReadingProgress value={readingProgress} accentColor={chapterTheme.accentVar} />

      <nav aria-label="Section table of contents" className="space-y-2.5">
        <h2 className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
          On This Page
        </h2>
        <ul className="space-y-1">
          {sections.map((section) => {
            const isActive = activeId === section.id;
            return (
              <li key={section.id}>
                <a
                  ref={(el) => {
                    linkRefs.current[section.id] = el;
                  }}
                  href={`#${section.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(e) => handleTocClick(e, section.id)}
                  style={isActive ? { color: chapterTheme.accentVar } : undefined}
                  className={cn(
                    'block rounded-md px-2 py-1 text-[13px] leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-surface font-semibold'
                      : 'text-muted-foreground hover:bg-surface/60 hover:text-foreground',
                  )}
                >
                  {section.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-2">
        <h2 className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
          Key Concepts
        </h2>
        <ul className="space-y-1 text-[13px] text-muted-foreground">
          {keyConcepts.map((concept) => (
            <li key={concept} className="leading-relaxed">
              {concept}
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-1 pt-1">
        <button
          type="button"
          onClick={() => toggleLessonComplete(lessonId)}
          className="flex min-h-[38px] w-full items-center gap-2 rounded-md py-1.5 text-left text-[13px] font-medium text-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          {isCompleted ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
          ) : (
            <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
          <span>{isCompleted ? 'Completed' : 'Mark as Complete'}</span>
        </button>

        <button
          type="button"
          onClick={() => toggleBookmark(lessonId)}
          className="flex min-h-[38px] w-full items-center gap-2 rounded-md py-1.5 text-left text-[13px] font-medium text-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <Bookmark
            className={
              isBookmarked
                ? 'h-4 w-4 shrink-0 fill-brand text-brand'
                : 'h-4 w-4 shrink-0 text-muted-foreground'
            }
          />
          <span>{isBookmarked ? 'Bookmarked' : 'Bookmark Lesson'}</span>
        </button>
      </div>

      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between text-[12.5px] text-muted-foreground">
          <span>Course Progress</span>
          <span className="font-mono font-semibold text-foreground">{overallPercent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Course progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={overallPercent}
          className="h-1 w-full overflow-hidden rounded-full bg-secondary"
        >
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${overallPercent}%`, backgroundColor: chapterTheme.accentVar }}
          />
        </div>
        <p className="text-[12.5px] text-muted-foreground">
          {completedLessonIds.length} of {TOTAL_LESSONS} lessons completed
        </p>
      </div>
    </div>
  );
}
