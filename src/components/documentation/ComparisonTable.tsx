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
    <div className="my-6 overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          {caption && (
            <caption className="border-b border-border bg-surface px-4 py-2 text-left font-medium text-muted-foreground">
              {caption}
            </caption>
          )}
          <thead>
            <tr className="border-b border-border bg-surface/70">
              {headers.map((header, idx) => (
                <th
                  key={header}
                  scope="col"
                  className={cn(
                    'px-4 py-2.5 font-semibold text-foreground',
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
                      'px-4 py-2.5 align-top leading-relaxed',
                      cIdx === 0 ? 'font-medium text-foreground' : 'text-muted-foreground',
                      highlightColumn === cIdx && 'bg-brand-subtle/20 text-foreground'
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
