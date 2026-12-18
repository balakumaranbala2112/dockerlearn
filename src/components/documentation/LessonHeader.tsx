import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  FileText,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { ChapterMotif } from './ChapterMotif';
import { TOTAL_LESSONS, getLessonUrl } from '@/data/curriculum/chapters';
import { getChapterTheme } from '@/lib/chapterThemes';
import type { DifficultyLevel } from '@/data/curriculum/types';
import { useLearningStore, type PreferredStack, type ReadingDepth } from '@/stores/useLearningStore';
import { getLessonSourceMeta } from '@/content/registry';
import { convertMdxToCleanMarkdown } from '@/lib/mdxToMarkdown';
import { copyTextToClipboard } from '@/lib/copyText';
import { cn } from '@/lib/utils';

interface LessonHeaderProps {
  lessonId: string;
  lessonNumber: number;
  lessonSlug: string;
  title: string;
  summary: string;
  readingTimeMinutes: number;
  chapterNumber: string;
  chapterTitle: string;
  chapterSlug: string;
  firstChapterLessonSlug: string;
  level: DifficultyLevel;
  prerequisites?: string[];
  rawMdx?: string | null;
  hasStackVariants?: boolean;
}

const STACK_OPTIONS: { id: PreferredStack; label: string }[] = [
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
  { id: 'go', label: 'Go' },
];

const DEPTH_OPTIONS: { id: ReadingDepth; label: string }[] = [
  { id: 'beginner', label: 'Beginner Guide' },
  { id: 'internals', label: 'Deep Internals' },
];

export function LessonHeader({
  lessonId,
  lessonNumber,
  lessonSlug,
  title,
  summary,
  readingTimeMinutes,
  chapterNumber,
  chapterTitle,
  chapterSlug,
  firstChapterLessonSlug,
  level,
  prerequisites,
  rawMdx,
  hasStackVariants = false,
}: LessonHeaderProps) {
  const {
    completedLessonIds,
    bookmarkedLessonIds,
    preferredStack,
    readingDepth,
    setPreferredStack,
    setReadingDepth,
    toggleLessonComplete,
    toggleBookmark,
  } = useLearningStore();

  const [copiedMd, setCopiedMd] = useState(false);

  const isCompleted = completedLessonIds.includes(lessonId);
  const isBookmarked = bookmarkedLessonIds.includes(lessonId);
  const chapterTheme = getChapterTheme(chapterNumber);
  const rawRoute = `${getLessonUrl(chapterSlug, lessonSlug)}/raw`;

  const stackLabel =
    preferredStack === 'python' ? 'Python' : preferredStack === 'go' ? 'Go' : 'Node.js';

  const handleCopyMarkdown = async () => {
    try {
      let source = rawMdx;
      if (!source) {
        const meta = getLessonSourceMeta(lessonId);
        if (meta) {
          source = await meta.loadRaw();
        }
      }
      const md = source
        ? convertMdxToCleanMarkdown(source, title)
        : `# ${title}\n\n${summary}\n`;
      const ok = await copyTextToClipboard(md);
      if (ok) {
        setCopiedMd(true);
        setTimeout(() => setCopiedMd(false), 1800);
      }
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <header className="space-y-4">
      {/* Breadcrumb on its own line on lg+; mobile uses single-line breadcrumb inside sticky bar */}
      <div className="space-y-1.5">
        <div className="hidden lg:block">
          <Breadcrumbs
            items={[
              { label: 'Docs', to: '/docs' },
              {
                label: `Chapter ${chapterNumber}: ${chapterTitle}`,
                to: getLessonUrl(chapterSlug, firstChapterLessonSlug),
              },
              { label: `${String(lessonNumber).padStart(2, '0')}. ${title}` },
            ]}
          />
        </div>

        {/* Copy & View Markdown row directly below breadcrumb, left aligned, plain text + icon */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs transition-colors cursor-pointer"
          >
            {copiedMd ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" />
                <span className="text-success">Copied Markdown</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Markdown</span>
              </>
            )}
          </button>
          <Link
            to={rawRoute}
            className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs transition-colors"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>View Markdown</span>
          </Link>
        </div>
      </div>

      {/* Lesson Hero directly on page background (no box/card/radius) */}
      <div className="pt-2">
        <div className="flex flex-col-reverse gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span
                className="font-mono font-semibold"
                style={{ color: chapterTheme.accentVar }}
              >
                Chapter {chapterNumber}
              </span>
              <span className="font-mono text-muted-foreground">
                Topic {String(lessonNumber).padStart(2, '0')} / {TOTAL_LESSONS}
              </span>
              <span className="font-medium text-foreground">{level}</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {readingTimeMinutes} min read
              </span>
            </div>

            <h1 className="type-h1 text-foreground">{title}</h1>

            <p className="lesson-prose text-prose">{summary}</p>

            {prerequisites && prerequisites.length > 0 && (
              <p className="text-[13px] text-muted-foreground">
                <span className="font-medium text-foreground/80">Helpful first: </span>
                {prerequisites.join(', ')}
              </p>
            )}
          </div>

          <ChapterMotif
            chapterNumber={chapterNumber}
            className="h-14 w-14 sm:h-20 sm:w-20"
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => toggleLessonComplete(lessonId)}
              style={!isCompleted ? { color: chapterTheme.accentVar } : undefined}
              className={cn(
                'inline-flex min-h-[36px] items-center gap-2 text-xs font-semibold hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs transition-opacity cursor-pointer',
                isCompleted && 'text-foreground'
              )}
            >
              {isCompleted ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <span>Completed</span>
                </>
              ) : (
                <>
                  <Circle className="h-4 w-4" />
                  <span>Mark Complete</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleBookmark(lessonId)}
              className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs transition-colors cursor-pointer"
            >
              <Bookmark
                className={isBookmarked ? 'h-4 w-4 fill-brand text-brand' : 'h-4 w-4'}
              />
              <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div
              className="inline-flex items-center gap-1 rounded-full bg-surface p-1"
              role="group"
              aria-label="Reading depth mode"
            >
              {DEPTH_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReadingDepth(opt.id)}
                  className={cn(
                    'min-h-[32px] rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    readingDepth === opt.id
                      ? 'bg-background font-semibold text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {hasStackVariants && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-muted-foreground">
                  Showing examples for{' '}
                  <span className="font-semibold text-foreground">{stackLabel}</span>
                </span>
                <div
                  className="inline-flex items-center gap-2"
                  role="group"
                  aria-label="Lesson example stack"
                >
                  {STACK_OPTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPreferredStack(item.id)}
                      className={cn(
                        'min-h-[32px] px-2 py-0.5 font-mono text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs',
                        preferredStack === item.id
                          ? 'font-bold text-brand underline decoration-2 underline-offset-4'
                          : 'font-medium text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
