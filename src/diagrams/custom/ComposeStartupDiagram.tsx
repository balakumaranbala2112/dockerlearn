import { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const TIMELINE_STEPS = [
  {
    label: 't = 0s · Create Network & Volumes',
    db: 'pending',
    api: 'waiting',
    web: 'waiting',
    note: 'Compose provisions app_default bridge network and pgdata volume before booting any container.',
  },
  {
    label: 't = 1s · Start db (HEALTHCHECK: starting)',
    db: 'starting',
    api: 'waiting (blocked on service_healthy)',
    web: 'waiting',
    note: 'Postgres starts initializing data files. Naive depends_on would launch api now and crash with ECONNREFUSED!',
  },
  {
    label: 't = 4s · pg_isready succeeds (healthy)',
    db: 'healthy',
    api: 'starting',
    web: 'starting',
    note: 'HEALTHCHECK passes! Compose unlocks api and web containers cleanly.',
  },
  {
    label: 't = 5s · Full Stack Ready',
    db: 'healthy',
    api: 'running (:3000)',
    web: 'running (:80)',
    note: 'All services pass health probes and resolve each other over Compose DNS.',
  },
];

export function ComposeStartupDiagram() {
  const [step, setStep] = useState(0);
  const current = TIMELINE_STEPS[step];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/70 px-4 py-2.5">
        <span className="font-mono text-xs font-semibold text-foreground">{current.label}</span>
        <div className="flex gap-1.5">
          <Button
            type="button"
            variant="brand"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setStep((s) => (s + 1) % TIMELINE_STEPS.length)}
          >
            <Play className="h-3.5 w-3.5" />
            Advance Timeline ({step + 1}/{TIMELINE_STEPS.length})
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setStep(0)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-diagram-grid p-4 sm:p-5 space-y-3">
        {[
          { name: 'db (Postgres + HEALTHCHECK)', status: current.db, width: step >= 1 ? '100%' : '20%' },
          { name: 'api (depends_on: service_healthy)', status: current.api, width: step >= 2 ? '100%' : '15%' },
          { name: 'web (Nginx Reverse Proxy)', status: current.web, width: step >= 2 ? '100%' : '15%' },
        ].map((row) => (
          <div key={row.name} className="rounded-lg border border-border bg-card p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-foreground">{row.name}</span>
              <Badge
                variant={
                  row.status.includes('healthy') || row.status.includes('running')
                    ? 'success'
                    : row.status.includes('starting')
                    ? 'warning'
                    : 'secondary'
                }
                className="font-mono text-xs"
              >
                {row.status}
              </Badge>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: row.width }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-brand/25 bg-brand-subtle/35 px-4 py-3 text-sm text-prose">
        {current.note}
      </div>
    </div>
  );
}
