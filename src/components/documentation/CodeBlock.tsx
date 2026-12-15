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
        'my-5 overflow-hidden rounded-lg border border-code-border bg-code-bg',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-code-border bg-surface px-3.5 py-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <FileCode2 className="h-3.5 w-3.5 text-brand" />
          <span className="font-mono font-medium text-foreground">
            {filename ?? displayLang}
          </span>
          {filename && displayLang !== 'text' && (
            <span className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] uppercase">
              {displayLang}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {highlightedHtml ? (
        <div
          className="overflow-x-auto p-4 text-xs leading-6 [&>pre]:!bg-transparent [&>pre]:!m-0 [&>pre]:!p-0 [&_code]:font-mono"
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        />
      ) : (
        <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-foreground">
          <code>{trimmedCode}</code>
        </pre>
      )}
    </div>
  );
}
