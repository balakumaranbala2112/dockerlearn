interface ReadingProgressProps {
  value: number;
  label?: string;
  accentColor?: string;
}

export function ReadingProgress({
  value,
  label = 'Reading Progress',
  accentColor = 'var(--brand)',
}: ReadingProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span>{label}</span>
        <span className="font-mono text-foreground">{clamped}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="relative h-2 w-full overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full transition-all duration-300 ease-out"
          style={{ width: `${clamped}%`, backgroundColor: accentColor }}
        />
      </div>
    </div>
  );
}
