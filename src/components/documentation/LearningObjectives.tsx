import { CheckCircle2, Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface LearningObjectivesProps {
  objectives: string[];
  id?: string;
}

export function LearningObjectives({
  objectives,
  id = 'learning-objectives',
}: LearningObjectivesProps) {
  return (
    <section id={id} className="my-7 scroll-mt-20">
      <Card className="border-border bg-surface/40">
        <CardHeader className="border-b border-border bg-surface/70 py-3">
          <CardTitle className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
            <Target className="h-4 w-4 text-brand" />
            <span>Learning Objectives</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <ul className="space-y-3 text-base text-prose">
            {objectives.map((objective) => (
              <li key={objective} className="flex items-start gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-brand" />
                <span className="leading-relaxed">{objective}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
