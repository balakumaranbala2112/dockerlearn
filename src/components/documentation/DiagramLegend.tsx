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
    <div className="my-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-surface/60 px-3.5 py-2.5 text-xs">
      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Legend:
      </span>
      {items.map((item) => (
        <div key={item.label} className="inline-flex items-center gap-1.5">
          <span className={`h-3 w-3 rounded-xs border border-border ${item.colorClass}`} />
          <span className="font-medium text-foreground">{item.label}</span>
          {item.description && (
            <span className="text-muted-foreground">: {item.description}</span>
          )}
        </div>
      ))}
    </div>
  );
}
