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
    <section id={id} className="my-8 scroll-mt-20">
      <Card className="border-border bg-surface/60">
        <CardHeader className="border-b border-border py-3">
          <CardTitle className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
            <Lightbulb className="h-4 w-4 text-brand" />
            <span>Key Takeaways</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <ul className="space-y-3 text-base text-prose">
            {items.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
