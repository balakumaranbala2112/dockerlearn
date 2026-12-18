import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  ChevronDown,
  Copy,
  FileCode2,
  ListChecks,
  Square,
  Trash2,
} from 'lucide-react';
import { CodeBlock, TerminalBlock } from '@/components/documentation';
import type {
  CommandArgumentExplanation,
  ProjectCommand,
  ProjectFile,
  ProjectTroubleshootingItem,
} from '@/data/projects';
import { copyTextToClipboard } from '@/lib/copyText';
import { cn } from '@/lib/utils';

type OsVariant = 'unix' | 'windows';

export function BeforeYouStartList({ items }: { items?: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <section aria-label="Before you start" className="rounded-2xl bg-surface/55 p-5 space-y-2.5">
      <h2 className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
        Before You Start
      </h2>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-prose">
            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProjectFilesSection({ files }: { files?: ProjectFile[] }) {
  if (!files || files.length === 0) return null;

  return (
    <section aria-label="Files to create" className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-lg font-bold text-foreground">
          Files to Create ({files.length})
        </h2>
        <p className="text-[13px] text-muted-foreground">
          Create each file exactly at the path shown with the complete contents below.
        </p>
      </div>

      <div className="space-y-5">
        {files.map((file) => (
          <div key={file.path} className="space-y-2">
            <div className="flex items-center gap-2 text-[13px] font-mono font-semibold text-foreground">
              <FileCode2 className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>{file.path}</span>
            </div>

            <CodeBlock
              code={file.content}
              language={file.language}
              filename={file.path}
              className="my-0"
            />

            {file.explanation && file.explanation.length > 0 && (
              <details className="rounded-2xl bg-surface/45 px-4 py-3 text-sm">
                <summary className="cursor-pointer font-medium text-foreground hover:text-brand transition-colors">
                  What each line does in {file.path}
                </summary>
                <dl className="mt-3 space-y-2">
                  {file.explanation.map((item) => (
                    <div
                      key={`${file.path}-${item.lines}`}
                      className="grid grid-cols-1 gap-1 sm:grid-cols-[130px_1fr] sm:gap-3"
                    >
                      <dt className="font-mono text-[12.5px] font-semibold text-brand">
                        {item.lines}
                      </dt>
                      <dd className="leading-relaxed text-prose">{item.note}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProjectCommandsList({
  commands,
  stepIndex,
}: {
  commands: ProjectCommand[];
  stepIndex: number;
}) {
  const [osVariant, setOsVariant] = useState<OsVariant>('unix');
  const [copiedAll, setCopiedAll] = useState(false);
  const hasWindowsVariants = commands.some((c) => Boolean(c.windowsCommand));

  const handleCopyAll = async () => {
    const joined = commands
      .map((c) => (osVariant === 'windows' && c.windowsCommand ? c.windowsCommand : c.command))
      .join('\n');
    const ok = await copyTextToClipboard(joined);
    if (ok) {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {hasWindowsVariants ? (
          <div
            role="group"
            aria-label="Operating system command syntax"
            className="inline-flex rounded-xl bg-surface p-1 text-[13px]"
          >
            <button
              type="button"
              onClick={() => setOsVariant('unix')}
              aria-pressed={osVariant === 'unix'}
              className={cn(
                'min-h-[34px] rounded-lg px-3 py-1 font-medium transition-colors cursor-pointer',
                osVariant === 'unix'
                  ? 'bg-background font-semibold text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              macOS / Linux
            </button>
            <button
              type="button"
              onClick={() => setOsVariant('windows')}
              aria-pressed={osVariant === 'windows'}
              className={cn(
                'min-h-[34px] rounded-lg px-3 py-1 font-medium transition-colors cursor-pointer',
                osVariant === 'windows'
                  ? 'bg-background font-semibold text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Windows PowerShell
            </button>
          </div>
        ) : (
          <span className="text-[13px] text-muted-foreground">
            Run these {commands.length} command{commands.length === 1 ? '' : 's'} in order
          </span>
        )}

        <button
          type="button"
          onClick={handleCopyAll}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-foreground hover:text-brand transition-colors cursor-pointer"
        >
          {copiedAll ? (
            <>
              <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              <span className="text-success">Copied all commands</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>Copy all commands for this step</span>
            </>
          )}
        </button>
      </div>

      {commands.map((cmd, idx) => {
        const activeCmd =
          osVariant === 'windows' && cmd.windowsCommand ? cmd.windowsCommand : cmd.command;
        return (
          <article
            key={`${stepIndex}-${cmd.label}-${idx}`}
            className="space-y-3 rounded-2xl bg-surface/40 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-foreground">
                <span className="mr-2 font-mono text-[13px] text-brand">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                {cmd.label}
              </h3>
              {cmd.windowsCommand && osVariant === 'windows' && (
                <span className="rounded-full bg-brand-subtle px-2.5 py-0.5 font-mono text-[12.5px] font-medium text-brand">
                  PowerShell syntax
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-prose">{cmd.explanation}</p>

            <TerminalBlock
              command={activeCmd}
              output={cmd.expectedOutput}
              title={`Command ${idx + 1} · ${osVariant === 'windows' && cmd.windowsCommand ? 'PowerShell' : 'Terminal'}`}
              className="my-2"
            />

            {cmd.outputAnnotations && cmd.outputAnnotations.length > 0 && (
              <div className="space-y-1.5 rounded-xl bg-background/80 p-3.5">
                <p className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
                  Reading the output
                </p>
                <ol className="space-y-1.5 text-[13px]">
                  {cmd.outputAnnotations.map((ann, annIdx) => (
                    <li key={`${ann.match}-${annIdx}`} className="flex items-start gap-2">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-subtle font-mono text-[12.5px] font-bold text-brand">
                        {annIdx + 1}
                      </span>
                      <span className="leading-relaxed text-prose">
                        <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[12.5px] font-semibold text-foreground">
                          {ann.match}
                        </code>{' '}
                        {ann.note}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {cmd.variesNote && (
              <p className="text-[13px] text-muted-foreground">
                <strong className="font-semibold text-foreground">Your values will differ: </strong>
                {cmd.variesNote}
              </p>
            )}

            {cmd.breakdown && cmd.breakdown.length > 0 && (
              <CommandBreakdownList items={cmd.breakdown} />
            )}
          </article>
        );
      })}
    </div>
  );
}

export function CommandBreakdownList({ items }: { items: CommandArgumentExplanation[] }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-2 rounded-2xl bg-surface/45 p-4 sm:p-5">
      <h3 className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
        What every part means
      </h3>
      <dl className="space-y-2 text-sm">
        {items.map((item) => (
          <div
            key={item.token}
            className="grid grid-cols-1 gap-1 sm:grid-cols-[200px_1fr] sm:gap-3"
          >
            <dt className="font-mono text-[13px] font-semibold text-foreground break-words">
              {item.token}
            </dt>
            <dd className="leading-relaxed text-prose">{item.meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function DoneWhenChecklist({
  items,
  stepId,
}: {
  items?: string[];
  stepId: string;
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  if (!items || items.length === 0) return null;

  const doneCount = items.filter((_, i) => checked[`${stepId}:${i}`]).length;

  return (
    <section
      aria-label="You are done when"
      className="rounded-2xl bg-emerald-500/10 p-5 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-success" aria-hidden="true" />
          <h2 className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-success">
            Done When ({doneCount}/{items.length})
          </h2>
        </div>
      </div>
      <ul className="space-y-2">
        {items.map((item, idx) => {
          const key = `${stepId}:${idx}`;
          const isChecked = Boolean(checked[key]);
          return (
            <li key={key}>
              <button
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                onClick={() => setChecked((prev) => ({ ...prev, [key]: !prev[key] }))}
                className="flex min-h-[36px] w-full items-start gap-2.5 rounded-lg px-2 py-1 text-left text-sm text-foreground hover:bg-background/50 transition-colors cursor-pointer"
              >
                {isChecked ? (
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <span className={cn(isChecked && 'line-through text-muted-foreground')}>
                  {item}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function StepTroubleshootingAccordion({
  items,
  fallback,
}: {
  items?: ProjectTroubleshootingItem[];
  fallback?: { symptom: string; fix: string };
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const list: ProjectTroubleshootingItem[] =
    items && items.length > 0
      ? items
      : fallback
        ? [{ symptom: fallback.symptom, cause: 'Common setup or runtime mismatch.', fix: fallback.fix }]
        : [];

  if (list.length === 0) return null;

  return (
    <section
      aria-label="Troubleshooting"
      className="rounded-2xl bg-amber-500/10 p-5 space-y-3"
    >
      <div className="flex items-center gap-2 font-mono text-[12.5px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <h2>Troubleshooting ({list.length})</h2>
      </div>

      <div className="space-y-2">
        {list.map((entry, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={`${entry.symptom}-${idx}`} className="rounded-xl bg-background/70">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx((prev) => (prev === idx ? null : idx))}
                className="flex min-h-[42px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm font-semibold text-foreground cursor-pointer"
              >
                <span>{entry.symptom}</span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
                    isOpen && 'rotate-180'
                  )}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-3.5 pb-3 pt-1 space-y-1.5 text-sm leading-relaxed text-prose">
                  <p>
                    <strong className="font-semibold text-foreground">Why it happens: </strong>
                    {entry.cause}
                  </p>
                  <p>
                    <strong className="font-semibold text-foreground">Fix: </strong>
                    {entry.fix}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function StepCleanupNote({ cleanup }: { cleanup?: string }) {
  if (!cleanup) return null;
  return (
    <section aria-label="Optional cleanup" className="rounded-2xl bg-surface/55 p-4 space-y-2">
      <div className="flex items-center gap-2 font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        <h2>Optional Cleanup (if pausing here)</h2>
      </div>
      <TerminalBlock command={cleanup} title="Cleanup command" className="my-1" />
    </section>
  );
}
