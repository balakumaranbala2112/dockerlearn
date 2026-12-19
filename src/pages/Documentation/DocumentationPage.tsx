import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MDXProvider } from '@mdx-js/react';
import { DocsLayout } from '@/components/layout/DocsLayout';
import {
  LessonHeader,
  PreviousNextNavigation,
} from '@/components/documentation';
import { LessonProvider } from '@/components/documentation/LessonContext';
import { mdxComponents } from '@/components/documentation/mdxComponents';
import {
  FALLBACK_TOC_SECTIONS,
  LessonFallbackRenderer,
} from '@/components/documentation/LessonFallbackRenderer';
import type { TocSection } from '@/components/navigation/TableOfContents';
import { Button } from '@/components/ui/button';
import {
  ALL_LESSONS,
  getAdjacentLessons,
  getLessonByPath,
  getLessonUrl,
} from '@/data/curriculum/chapters';
import {
  getLessonLoader,
  getLessonSourceMeta,
  type MdxLessonModule,
} from '@/content/registry';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildLessonJsonLd } from '@/lib/seoSchemas';

interface LoadedLessonBundle {
  lessonId: string;
  mod: MdxLessonModule | null;
  raw: string | null;
}

export function DocumentationPage() {
  const { chapterSlug, lessonSlug } = useParams<{
    chapterSlug?: string;
    lessonSlug?: string;
  }>();

  const resolved = getLessonByPath(chapterSlug, lessonSlug);
  const { recordLessonVisit, expandChapter } = useLearningStore();

  const [loaded, setLoaded] = useState<LoadedLessonBundle | null>(null);

  const activeLessonId = resolved?.lesson.id;
  const activeChapterId = resolved?.chapter.id;
  const hasLoader = Boolean(activeLessonId && getLessonLoader(activeLessonId));
  const loadingMdx = Boolean(activeLessonId && hasLoader && loaded?.lessonId !== activeLessonId);
  const mdxModule = loaded?.lessonId === activeLessonId ? loaded?.mod ?? null : null;
  const rawMdx = loaded?.lessonId === activeLessonId ? loaded?.raw ?? null : null;

  useDocumentTitle(
    resolved
      ? `${resolved.lesson.title} (Chapter ${resolved.chapter.number}) | DockerLearn`
      : 'Topic Not Found | DockerLearn',
    resolved
      ? `${resolved.lesson.summary} Learn ${resolved.lesson.title} with interactive architecture diagrams and hands-on examples.`
      : 'Documentation topic could not be found.',
    resolved
      ? {
          canonicalPath: getLessonUrl(resolved.chapter.slug, resolved.lesson.slug),
          ogType: 'article',
          jsonLd: buildLessonJsonLd({
            title: resolved.lesson.title,
            description: resolved.lesson.summary,
            path: getLessonUrl(resolved.chapter.slug, resolved.lesson.slug),
            chapterTitle: `Chapter ${resolved.chapter.number}: ${resolved.chapter.title}`,
            chapterPath: getLessonUrl(
              resolved.chapter.slug,
              resolved.chapter.lessons[0]?.slug ?? resolved.lesson.slug,
            ),
            difficulty: resolved.chapter.level,
          }),
        }
      : { noIndex: true },
  );

  useEffect(() => {
    if (activeLessonId && activeChapterId) {
      recordLessonVisit(activeLessonId);
      expandChapter(activeChapterId);
    }
  }, [activeLessonId, activeChapterId, recordLessonVisit, expandChapter]);

  useEffect(() => {
    if (!activeLessonId) {
      setLoaded(null);
      return;
    }

    const loader = getLessonLoader(activeLessonId);
    const meta = getLessonSourceMeta(activeLessonId);
    if (!loader) {
      setLoaded({ lessonId: activeLessonId, mod: null, raw: null });
      return;
    }

    let cancelled = false;

    Promise.all([loader(), meta ? meta.loadRaw() : Promise.resolve(null)])
      .then(([mod, raw]) => {
        if (!cancelled) {
          setLoaded({ lessonId: activeLessonId, mod, raw });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoaded({ lessonId: activeLessonId, mod: null, raw: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeLessonId]);

  if (!resolved) {
    const fallback = ALL_LESSONS[0];
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <p className="font-mono text-xs uppercase tracking-wider text-brand">
          404 · Topic Not Found
        </p>
        <h1 className="text-2xl font-semibold">This documentation topic could not be found.</h1>
        <p className="text-sm text-muted-foreground">
          The URL may have changed or the topic slug does not match the curriculum.
        </p>
        <Button asChild variant="brand">
          <Link to={getLessonUrl(fallback.chapterSlug, fallback.slug)}>
            Go to Chapter 01 · {fallback.title}
          </Link>
        </Button>
      </div>
    );
  }

  const { chapter, lesson } = resolved;
  const { previous, next } = getAdjacentLessons(lesson.id);
  const tocSections: TocSection[] =
    mdxModule?.sections && mdxModule.sections.length > 0
      ? mdxModule.sections
      : FALLBACK_TOC_SECTIONS;

  const MdxContent = mdxModule?.default;
  const hasStackVariants = Boolean(
    typeof rawMdx === 'string' && rawMdx.includes('<StackExamples')
  );

  return (
    <DocsLayout
      currentLessonId={lesson.id}
      chapterNumber={chapter.number}
      chapterTitle={`Ch ${chapter.number} · ${chapter.shortTitle}`}
      lessonTitle={lesson.title}
      tocSections={tocSections}
      keyConcepts={lesson.keyConcepts}
    >
      <LessonHeader
        lessonId={lesson.id}
        lessonNumber={lesson.number}
        lessonSlug={lesson.slug}
        title={lesson.title}
        summary={lesson.summary}
        readingTimeMinutes={lesson.readingTimeMinutes}
        chapterNumber={chapter.number}
        chapterTitle={chapter.shortTitle}
        chapterSlug={chapter.slug}
        firstChapterLessonSlug={chapter.lessons[0].slug}
        level={chapter.level}
        prerequisites={chapter.prerequisites}
        rawMdx={rawMdx}
        hasStackVariants={hasStackVariants}
      />

      <article key={lesson.id} className="py-6">
        <LessonProvider lessonId={lesson.id}>
          {loadingMdx ? (
            <div className="min-h-[75vh] space-y-4 py-6" aria-busy="true" aria-label="Loading lesson content">
              <div className="h-5 w-48 animate-pulse rounded bg-secondary" />
              <div className="h-24 w-full animate-pulse rounded-lg bg-secondary" />
              <div className="h-40 w-full animate-pulse rounded-lg bg-secondary" />
            </div>
          ) : MdxContent ? (
            <MDXProvider components={mdxComponents}>
              <MdxContent />
            </MDXProvider>
          ) : (
            <LessonFallbackRenderer chapter={chapter} lesson={lesson} />
          )}
        </LessonProvider>
      </article>

      <PreviousNextNavigation
        lessonId={lesson.id}
        lessonTitle={lesson.title}
        previous={previous}
        next={next}
        currentChapter={{
          id: chapter.id,
          number: chapter.number,
          slug: chapter.slug,
          shortTitle: chapter.shortTitle,
        }}
      />
    </DocsLayout>
  );
}
