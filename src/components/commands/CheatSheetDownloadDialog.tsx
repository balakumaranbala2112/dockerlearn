import { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import {
  ALL_CHEAT_SHEET_CATEGORIES,
  buildCheatSheetMarkdown,
  generateCheatSheetPdfBytes,
  triggerFileDownload,
  type CheatSheetCategory,
  type CheatSheetFormat,
} from '@/lib/cheatSheetGenerator';

interface CheatSheetDownloadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultFormat?: CheatSheetFormat;
}

export function CheatSheetDownloadDialog({
  open,
  onOpenChange,
  defaultFormat = 'pdf',
}: CheatSheetDownloadDialogProps) {
  const [format, setFormat] = useState<CheatSheetFormat>(defaultFormat);
  const [selectedCategories, setSelectedCategories] = useState<CheatSheetCategory[]>(
    ALL_CHEAT_SHEET_CATEGORIES,
  );
  const [includeFlags, setIncludeFlags] = useState(true);
  const [includeExamples, setIncludeExamples] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    setFormat(defaultFormat);
  }, [defaultFormat]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const toggleCategory = (cat: CheatSheetCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const handleDownload = async () => {
    if (selectedCategories.length === 0 || isDownloading) return;
    setIsDownloading(true);
    try {
      const options = {
        categories: selectedCategories,
        includeFlags,
        includeExamples,
      };
      if (format === 'markdown') {
        const md = buildCheatSheetMarkdown(options);
        triggerFileDownload('docker-cheatsheet.md', md, 'text/markdown;charset=utf-8');
      } else {
        const pdfBytes = await generateCheatSheetPdfBytes(options);
        const copy = new Uint8Array(pdfBytes.byteLength);
        copy.set(pdfBytes);
        triggerFileDownload('docker-cheatsheet.pdf', copy.buffer, 'application/pdf');
      }
      onOpenChange(false);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={() => onOpenChange(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cheatsheet-dialog-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-background p-6 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="cheatsheet-dialog-title"
              className="font-display text-xl font-bold text-foreground"
            >
              Download cheat sheet
            </h2>
            <p className="text-sm text-muted-foreground">
              Choose format, sections, and level of detail. Generated cleanly in your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close download options"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-surface text-foreground hover:bg-accent cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Format Selector */}
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Format
            </span>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Export format">
              {(['pdf', 'markdown'] as const).map((fmt) => {
                const active = format === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setFormat(fmt)}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-surface text-foreground hover:bg-accent'
                    }`}
                  >
                    {fmt === 'pdf' ? (
                      <Download className="h-4 w-4" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                    <span>{fmt === 'pdf' ? 'PDF (A4, 2-Column)' : 'Markdown (.md)'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section Checkboxes */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Sections ({selectedCategories.length} / {ALL_CHEAT_SHEET_CATEGORIES.length})
              </span>
              <div className="flex gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSelectedCategories(ALL_CHEAT_SHEET_CATEGORIES)}
                  className="text-primary hover:underline cursor-pointer"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategories([])}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {ALL_CHEAT_SHEET_CATEGORIES.map((category) => {
                const checked = selectedCategories.includes(category);
                return (
                  <label
                    key={category}
                    className="flex min-h-[38px] items-center gap-2.5 rounded-lg bg-surface/75 px-3 py-1.5 text-sm text-foreground cursor-pointer hover:bg-surface"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(category)}
                      className="h-4 w-4 accent-brand"
                    />
                    <span>{category}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Detail Toggles */}
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Options
            </span>
            <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
              <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFlags}
                  onChange={(e) => setIncludeFlags(e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
                <span>Include flag explanations</span>
              </label>
              <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeExamples}
                  onChange={(e) => setIncludeExamples(e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
                <span>Include examples</span>
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="min-h-[44px] rounded-xl bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-accent cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedCategories.length === 0 || isDownloading}
              onClick={handleDownload}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-45 transition-opacity cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>
                {isDownloading
                  ? 'Generating...'
                  : format === 'pdf'
                    ? 'Download PDF'
                    : 'Download Markdown'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
