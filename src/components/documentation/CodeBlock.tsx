import { useEffect, useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { highlightCodeToHtml, normalizeLanguage } from '@/lib/shiki';
import { useThemeStore } from '@/stores/useThemeStore';
import { cn } from '@/lib/utils';

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  className?: string;
}

export function CodeBlock({
  code,
  language = 'text',
  filename,
  className,
}: CodeBlockProps) {
  const theme = useThemeStore((s) => s.theme);
  const [copied, setCopied] = useState(false);
  const [highlightedHtml, setHighlightedHtml] = useState<string>('');
  const trimmedCode = code.replace(/\n$/, '');
  const displayLang = normalizeLanguage(language);

  useEffect(() => {
    let active = true;
    highlightCodeToHtml(trimmedCode, language, theme)
      .then((html) => {
        if (active) setHighlightedHtml(html);
      })
      .catch(() => {
        if (active) setHighlightedHtml('');
      });
    return () => {
      active = false;
    };
  }, [trimmedCode, language, theme]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trimmedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div
      className={cn(
        'my-6 overflow-hidden rounded-xl border border-code-border bg-code-bg shadow-2xs',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-code-border bg-surface px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <FileCode2 className="h-4 w-4 text-brand" />
          <span className="font-mono font-semibold text-foreground">
            {filename ?? displayLang}
          </span>
          {filename && displayLang !== 'text' && (
            <span className="rounded border border-border bg-background px-2 py-0.5 font-mono text-xs uppercase">
              {displayLang}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1 text-xs font-medium text-muted-foreground hover:border-border hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-success" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {highlightedHtml ? (
        <div
          className="overflow-x-auto p-4 text-sm leading-6 [&>pre]:!bg-transparent [&>pre]:!m-0 [&>pre]:!p-0 [&_code]:font-mono"
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        />
      ) : (
        <pre className="overflow-x-auto p-4 font-mono text-sm leading-6 text-foreground">
          <code>{trimmedCode}</code>
        </pre>
      )}
    </div>
  );
}
