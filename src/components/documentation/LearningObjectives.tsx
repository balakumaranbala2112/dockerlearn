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
    <section id={id} className="my-6 scroll-mt-20">
      <Card>
        <CardHeader className="border-b border-border bg-surface/60 py-3">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground">
            <Target className="h-3.5 w-3.5 text-brand" />
            <span>Learning Objectives</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <ul className="space-y-2.5 text-sm text-foreground">
            {objectives.map((objective) => (
              <li key={objective} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span className="leading-relaxed">{objective}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
