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
    <section id={id} className="my-7 space-y-3 scroll-mt-20">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
        {badge && (
          <Badge variant={badge.variant} className="text-[11px]">
            {badge.label}
          </Badge>
        )}
      </div>
      <div className="space-y-3 text-sm leading-7 text-muted-foreground">{children}</div>
    </section>
  );
}
