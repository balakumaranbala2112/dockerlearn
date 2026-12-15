import { Lightbulb } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface KeyTakeawaysProps {
  items: string[];
  id?: string;
}

export function KeyTakeaways({
  items,
  id = 'key-takeaways',
}: KeyTakeawaysProps) {
  return (
    <section id={id} className="my-7 scroll-mt-20">
      <Card className="bg-surface/50">
        <CardHeader className="border-b border-border py-3">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground">
            <Lightbulb className="h-3.5 w-3.5 text-brand" />
            <span>Key Takeaways</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <ul className="space-y-2 text-sm text-muted-foreground">
            {items.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                <span className="leading-relaxed text-foreground/90">{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
