export interface LegendItem {
  label: string;
  colorClass: string;
  description?: string;
}

interface DiagramLegendProps {
  items: LegendItem[];
}

export function DiagramLegend({ items }: DiagramLegendProps) {
  return (
    <div className="my-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-border bg-surface/50 px-3.5 py-2 text-xs">
      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Legend:
      </span>
      {items.map((item) => (
        <div key={item.label} className="inline-flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-xs border border-border ${item.colorClass}`} />
          <span className="font-medium text-foreground">{item.label}</span>
          {item.description && (
            <span className="text-muted-foreground">— {item.description}</span>
          )}
        </div>
      ))}
    </div>
  );
}
