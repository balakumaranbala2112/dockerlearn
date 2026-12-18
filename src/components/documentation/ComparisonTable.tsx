import { cn } from '@/lib/utils';
import { FormattedInlineText } from '@/lib/formatInlineCode';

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
    <div className="my-7 max-w-full overflow-hidden rounded-2xl bg-surface/70">
      <div className="max-w-full overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          {caption && (
            <caption className="bg-surface px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {caption}
            </caption>
          )}
          <thead>
            <tr className="bg-surface">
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
          <tbody className="">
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
                    <FormattedInlineText text={cell} />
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
