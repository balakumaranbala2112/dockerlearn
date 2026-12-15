import { Progress } from '@/components/ui/progress';

interface ReadingProgressProps {
  value: number;
  label?: string;
}

export function ReadingProgress({
  value,
  label = 'Reading Progress',
}: ReadingProgressProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span>{label}</span>
        <span className="font-mono">{value}%</span>
      </div>
      <Progress value={value} className="h-1.5" />
    </div>
  );
}
