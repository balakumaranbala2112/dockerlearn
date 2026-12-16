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
    <div className="my-7 space-y-3">
      <h3 className="font-display text-base font-bold tracking-tight text-foreground">{title}</h3>
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {items.map((item) => (
          <div
            key={item.name}
            className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-12 sm:gap-4"
          >
            <div className="sm:col-span-4">
              <div className="font-mono text-sm font-semibold text-foreground">{item.name}</div>
              {item.mechanism && (
                <div className="mt-1 font-mono text-xs text-brand">{item.mechanism}</div>
              )}
            </div>
            <div className="text-sm leading-relaxed text-prose sm:col-span-8">
              {item.role}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
