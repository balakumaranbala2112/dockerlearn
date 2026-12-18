import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, ExternalLink } from 'lucide-react';
import { getLessonByPath, getLessonUrl } from '@/data/curriculum/chapters';
import { getLessonSourceMeta } from '@/content/registry';
import { convertMdxToCleanMarkdown } from '@/lib/mdxToMarkdown';
import { getGitHubRequestChangesUrl, isGitHubConfigured } from '@/config/site';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function RawLessonPage() {
  const { chapterSlug, lessonSlug } = useParams<{
    chapterSlug?: string;
    lessonSlug?: string;
  }>();

  const resolved = getLessonByPath(chapterSlug, lessonSlug);
  const [markdown, setMarkdown] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useDocumentTitle(
    resolved
      ? `${resolved.lesson.title} (Markdown) | DockerLearn`
      : 'Markdown Not Found | DockerLearn',
    resolved ? resolved.lesson.summary : 'Raw Markdown lesson source.',
    { noIndex: true },
  );

  useEffect(() => {
    if (!resolved) {
      setLoading(false);
      return;
    }
    const meta = getLessonSourceMeta(resolved.lesson.id);
    if (!meta) {
      setMarkdown(`# ${resolved.lesson.title}\n\n${resolved.lesson.summary}\n`);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    meta
      .loadRaw()
      .then((raw) => {
        if (!cancelled) {
          setMarkdown(convertMdxToCleanMarkdown(raw, resolved.lesson.title));
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMarkdown(`# ${resolved.lesson.title}\n\n${resolved.lesson.summary}\n`);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [resolved?.lesson.id]);

  if (!resolved) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="type-h2 text-foreground">Markdown source not found</h1>
        <Link to="/docs" className="text-sm font-semibold text-brand hover:underline">
          Return to Documentation
        </Link>
      </div>
    );
  }

  const { chapter, lesson } = resolved;
  const lessonUrl = getLessonUrl(chapter.slug, lesson.slug);
  const githubConfigured = isGitHubConfigured();
  const suggestFixUrl = getGitHubRequestChangesUrl(
    lesson.title,
    typeof window !== 'undefined' ? window.location.href : lessonUrl
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to={lessonUrl}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to interactive lesson</span>
        </Link>

        <div className="flex flex-wrap items-center gap-4 text-sm">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] items-center gap-1.5 font-medium text-foreground hover:text-brand cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied Markdown' : 'Copy Markdown'}</span>
          </button>

          <a
            href={githubConfigured ? suggestFixUrl : '#github-config'}
            target={githubConfigured ? '_blank' : undefined}
            rel={githubConfigured ? 'noreferrer' : undefined}
            className="inline-flex min-h-[40px] items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
          >
            <span>Report an error</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {loading ? (
        <div className="h-72 animate-pulse rounded-2xl bg-surface" />
      ) : (
        <pre className="overflow-x-auto rounded-2xl bg-surface p-6 font-mono text-sm leading-relaxed text-prose whitespace-pre-wrap">
          {markdown}
        </pre>
      )}
    </div>
  );
}
