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
import { useLearningStore, type PreferredStack } from '@/stores/useLearningStore';
import { getLessonSourceMeta } from '@/content/registry';
import { convertMdxToCleanMarkdown } from '@/lib/mdxToMarkdown';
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
  rawMdx?: string | null;
  hasStackVariants?: boolean;
}

const STACK_OPTIONS: { id: PreferredStack; label: string }[] = [
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
  { id: 'go', label: 'Go' },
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
  rawMdx,
  hasStackVariants = false,
}: LessonHeaderProps) {
  const {
    completedLessonIds,
    bookmarkedLessonIds,
    preferredStack,
    setPreferredStack,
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
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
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

        {/* Top-of-lesson borderless Markdown actions */}
        <div className="ml-auto flex items-center gap-4 text-xs font-medium text-muted-foreground">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-foreground transition-colors cursor-pointer"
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
            className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-foreground transition-colors"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>View Markdown</span>
          </Link>
        </div>
      </div>

      {/* Borderless Warm Hero Container */}
      <div className="rounded-3xl bg-surface/75 p-6 sm:p-8">
        <div className="flex flex-col-reverse gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center rounded-full px-3 py-0.5 font-mono text-xs font-semibold"
                style={{
                  backgroundColor: chapterTheme.subtleVar,
                  color: chapterTheme.accentVar,
                }}
              >
                Chapter {chapterNumber}
              </span>
              <span className="rounded-full bg-background/80 px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
                Topic {String(lessonNumber).padStart(2, '0')} / {TOTAL_LESSONS}
              </span>
              <span className="rounded-full bg-background/80 px-2.5 py-0.5 text-xs font-medium text-foreground">
                {level}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {readingTimeMinutes} min read
              </span>
            </div>

            <h1 className="type-h1 text-foreground">{title}</h1>

            <p className="lesson-prose text-prose">{summary}</p>
          </div>

          <ChapterMotif
            chapterNumber={chapterNumber}
            className="h-14 w-14 sm:h-20 sm:w-20"
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => toggleLessonComplete(lessonId)}
              style={
                !isCompleted
                  ? {
                      backgroundColor: chapterTheme.accentVar,
                      color: 'var(--chapter-btn-fg)',
                    }
                  : undefined
              }
              className={cn(
                'inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer',
                isCompleted && 'bg-background text-foreground'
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
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-background/85 px-4 py-2 text-xs font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
            >
              <Bookmark
                className={isBookmarked ? 'h-4 w-4 fill-brand text-brand' : 'h-4 w-4'}
              />
              <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
            </button>
          </div>

          {hasStackVariants && (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs text-muted-foreground">
                Showing examples for{' '}
                <span className="font-semibold text-foreground">{stackLabel}</span>
              </span>
              <div
                className="inline-flex items-center gap-1 rounded-full bg-background/85 p-1"
                role="group"
                aria-label="Lesson example stack"
              >
                {STACK_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPreferredStack(item.id)}
                    className={cn(
                      'min-h-[30px] rounded-full px-3 py-0.5 font-mono text-xs font-medium transition-colors cursor-pointer',
                      preferredStack === item.id
                        ? 'bg-brand text-brand-foreground'
                        : 'text-muted-foreground hover:text-foreground'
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
    </header>
  );
}
