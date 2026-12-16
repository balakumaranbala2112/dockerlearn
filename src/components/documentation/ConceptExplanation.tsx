import * as React from 'react';
import { Badge } from '@/components/ui/badge';

export type ExplanationKind =
  | 'mental-model'
  | 'implementation'
  | 'platform'
  | 'production';

interface ConceptExplanationProps {
  id?: string;
  title: string;
  kind?: ExplanationKind;
  children: React.ReactNode;
}

const KIND_LABELS: Record<ExplanationKind, { label: string; variant: 'secondary' | 'brand' | 'warning' | 'success' }> = {
  'mental-model': { label: 'Mental Model', variant: 'secondary' },
  implementation: { label: 'Actual Implementation', variant: 'brand' },
  platform: { label: 'Platform Behavior', variant: 'warning' },
  production: { label: 'Production Recommendation', variant: 'success' },
};

export function ConceptExplanation({
  id,
  title,
  kind,
  children,
}: ConceptExplanationProps) {
  const badge = kind ? KIND_LABELS[kind] : null;

  return (
    <section id={id} className="my-8 space-y-3.5 scroll-mt-20">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h2>
        {badge && (
          <Badge variant={badge.variant} className="text-xs">
            {badge.label}
          </Badge>
        )}
      </div>
      <div className="lesson-prose space-y-4">{children}</div>
    </section>
  );
}
