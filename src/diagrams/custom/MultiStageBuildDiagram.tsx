import { useState } from 'react';
import { ArrowRight, PackageCheck, Wrench } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function MultiStageBuildDiagram() {
  const [stageMode, setStageMode] = useState<'multistage' | 'single'>('multistage');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/70 px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">Build Strategy Comparison</span>
        <div className="inline-flex rounded-md border border-border bg-background p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setStageMode('multistage')}
            className={cn(
              'rounded px-3 py-1 font-medium cursor-pointer',
              stageMode === 'multistage'
                ? 'bg-success text-brand-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Multi-Stage Build (~92 MB)
          </button>
          <button
            type="button"
            onClick={() => setStageMode('single')}
            className={cn(
              'rounded px-3 py-1 font-medium cursor-pointer',
              stageMode === 'single'
                ? 'bg-warning text-brand-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Single-Stage Build (~980 MB)
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-diagram-grid p-4 sm:p-6">
        {stageMode === 'multistage' ? (
          <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-11">
            <div className="md:col-span-5 rounded-xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-muted-foreground">
                  <Wrench className="h-3.5 w-3.5" />
                  STAGE 1: AS builder
                </span>
                <Badge variant="outline" className="font-mono text-xs">
                  980 MB (Discarded)
                </Badge>
              </div>
              <ul className="space-y-1 text-xs text-muted-foreground">
                <li>• Full Node / Go / Rust SDK + Compilers</li>
                <li>• devDependencies (TypeScript, Vite, ESLint)</li>
                <li>• Raw source files (src/*.ts)</li>
              </ul>
            </div>

            <div className="md:col-span-1 flex flex-col items-center justify-center gap-1 text-center">
              <ArrowRight className="h-5 w-5 text-success rotate-90 md:rotate-0" />
              <span className="font-mono text-xs font-semibold text-success">COPY --from</span>
            </div>

            <div className="md:col-span-5 rounded-xl border-2 border-success bg-card p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-success">
                  <PackageCheck className="h-3.5 w-3.5" />
                  STAGE 2: Final Image
                </span>
                <Badge variant="success" className="font-mono text-xs">
                  ~92 MB Shipped
                </Badge>
              </div>
              <ul className="space-y-1 text-xs text-prose">
                <li>• Minimal Alpine / Distroless runtime</li>
                <li>• Only compiled dist/ binary or bundle</li>
                <li>• Zero compilers, zero shells, smaller CVE surface</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border-2 border-warning bg-card p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-warning">
                SINGLE-STAGE IMAGE (Shipped Everything to Production)
              </span>
              <Badge variant="warning" className="font-mono text-xs">
                ~980 MB Shipped
              </Badge>
            </div>
            <p className="text-sm text-prose">
              Compilers, build caches, TypeScript source, and devDependencies all remain in the final
              production image, slowing pulls and increasing CVE vulnerabilities.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
