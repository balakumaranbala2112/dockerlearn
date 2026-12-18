import { CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormattedInlineText } from '@/lib/formatInlineCode';

interface RecapCardProps {
  id?: string;
  title?: string;
  items: string[];
}

export function RecapCard({
  id = 'recap',
  title = 'Quick Recap',
  items,
}: RecapCardProps) {
  return (
    <section id={id} className="my-8 scroll-mt-20">
      <Card className="border-border bg-surface/60">
        <CardHeader className=" py-3">
          <CardTitle className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span>{title}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <ul className="space-y-3 text-base text-prose">
            {items.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-success" />
                <span className="leading-relaxed">
                  <FormattedInlineText text={item} />
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
