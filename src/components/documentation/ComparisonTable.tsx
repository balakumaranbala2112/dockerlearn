import { cn } from '@/lib/utils';

interface ComparisonTableProps {
  headers: string[];
  rows: string[][];
  caption?: string;
  highlightColumn?: number;
}

export function ComparisonTable({
  headers,
  rows,
  caption,
  highlightColumn,
}: ComparisonTableProps) {
  return (
    <div className="my-7 overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          {caption && (
            <caption className="border-b border-border bg-surface px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {caption}
            </caption>
          )}
          <thead>
            <tr className="border-b border-border bg-surface/80">
              {headers.map((header, idx) => (
                <th
                  key={header}
                  scope="col"
                  className={cn(
                    'px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-foreground',
                    highlightColumn === idx && 'text-brand'
                  )}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-surface/40 transition-colors">
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={cn(
                      'px-4 py-3 align-top leading-relaxed',
                      cIdx === 0 ? 'font-semibold text-foreground' : 'text-prose',
                      highlightColumn === cIdx && 'bg-brand-subtle/30 font-medium text-foreground'
                    )}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
