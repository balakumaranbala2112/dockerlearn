export interface ComponentDetailItem {
  name: string;
  role: string;
  mechanism?: string;
}

interface ComponentDetailsProps {
  title?: string;
  items: ComponentDetailItem[];
}

export function ComponentDetails({
  title = 'Component Breakdown',
  items,
}: ComponentDetailsProps) {
  return (
    <div className="my-6 space-y-3">
      <h3 className="text-sm font-semibold tracking-tight text-foreground">{title}</h3>
      <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {items.map((item) => (
          <div
            key={item.name}
            className="grid grid-cols-1 gap-1.5 p-3.5 sm:grid-cols-12 sm:gap-4"
          >
            <div className="sm:col-span-4">
              <div className="font-mono text-xs font-semibold text-foreground">{item.name}</div>
              {item.mechanism && (
                <div className="mt-0.5 font-mono text-[11px] text-brand">{item.mechanism}</div>
              )}
            </div>
            <div className="text-xs leading-relaxed text-muted-foreground sm:col-span-8">
              {item.role}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
