import { useState } from 'react';
import { Lock, Pencil, Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ImageLayerInfo {
  id: string;
  instruction: string;
  digest: string;
  size: string;
  writable: boolean;
  cacheHint: string;
  description: string;
}

const IMAGE_LAYERS: ImageLayerInfo[] = [
  {
    id: 'upperdir',
    instruction: 'Container Writable Layer (upperdir)',
    digest: 'ephemeral-rw',
    size: '0 B initial (grows on write)',
    writable: true,
    cacheHint: 'Discarded on docker rm',
    description:
      'Mounted by OverlayFS on top of read-only image layers. Modifying an existing file triggers Copy-on-Write (copy-up) into this layer.',
  },
  {
    id: 'layer-5',
    instruction: 'COPY . .',
    digest: 'sha256:9f3a...1c4e',
    size: '4.2 MB',
    writable: false,
    cacheHint: 'Rebuilt on every code edit',
    description:
      'Copies application source files last so source changes never invalidate the expensive dependency install layer below.',
  },
  {
    id: 'layer-4',
    instruction: 'RUN npm ci --omit=dev',
    digest: 'sha256:4b12...88d1',
    size: '68.4 MB',
    writable: false,
    cacheHint: 'Cached unless package-lock.json changes',
    description:
      'Installs production Node.js dependencies into node_modules and commits the filesystem diff as an immutable read-only layer.',
  },
  {
    id: 'layer-3',
    instruction: 'COPY package*.json ./',
    digest: 'sha256:7d09...5a32',
    size: '48 KB',
    writable: false,
    cacheHint: 'Dependency manifest checkpoint',
    description:
      'Copying manifests separately before source code maximizes BuildKit layer cache hits across builds.',
  },
  {
    id: 'layer-2',
    instruction: 'WORKDIR /app',
    digest: 'sha256:metadata',
    size: '0 B',
    writable: false,
    cacheHint: 'Image config metadata',
    description:
      'Sets the working directory for subsequent instructions and container startup without adding filesystem bloat.',
  },
  {
    id: 'layer-1',
    instruction: 'FROM node:22-alpine',
    digest: 'sha256:a18c...30f9',
    size: '49.1 MB',
    writable: false,
    cacheHint: 'Shared base across containers',
    description:
      'Pulls the base Alpine Linux + Node.js runtime layers once; multiple containers share these exact read-only pages in host page cache.',
  },
];

export function ImageLayersDiagram() {
  const [selectedId, setSelectedId] = useState<string>('upperdir');
  const [cowSimulated, setCowSimulated] = useState(false);

  const selected = IMAGE_LAYERS.find((l) => l.id === selectedId) ?? IMAGE_LAYERS[0];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="lg:col-span-8 rounded-lg border border-border bg-diagram-grid p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Layers className="h-3.5 w-3.5 text-brand" />
            <span>OverlayFS Merged View (`merged = upperdir + lowerdir[]`)</span>
          </div>
          <Button
            type="button"
            variant={cowSimulated ? 'brand' : 'outline'}
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => {
              setCowSimulated((prev) => !prev);
              setSelectedId('upperdir');
            }}
          >
            {cowSimulated ? 'Reset Copy-on-Write' : 'Simulate Copy-on-Write'}
          </Button>
        </div>

        <div className="space-y-2">
          {IMAGE_LAYERS.map((layer) => {
            const isSelected = layer.id === selectedId;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setSelectedId(layer.id)}
                className={cn(
                  'flex w-full flex-wrap items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                  layer.writable
                    ? 'border-dashed border-brand/60 bg-brand-subtle/30'
                    : 'border-border bg-card',
                  isSelected && 'ring-2 ring-brand/30 border-brand'
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {layer.writable ? (
                    <Pencil className="h-3.5 w-3.5 shrink-0 text-brand" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-mono text-xs font-semibold text-foreground">
                      {layer.instruction}
                    </div>
                    <div className="truncate font-mono text-[10px] text-muted-foreground">
                      {layer.writable && cowSimulated
                        ? 'copy-up: /app/config.json copied from lowerdir -> modified in upperdir'
                        : layer.cacheHint}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {layer.digest}
                  </span>
                  <Badge variant={layer.writable ? 'brand' : 'secondary'} className="font-mono text-[10px]">
                    {layer.writable && cowSimulated ? '12 KB (RW)' : layer.size}
                  </Badge>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-4">
        <Card>
          <CardHeader className="border-b border-border bg-surface/60 pb-3">
            <div className="flex items-center justify-between">
              <Badge variant={selected.writable ? 'brand' : 'outline'} className="font-mono text-[10px]">
                {selected.writable ? 'Read-Write (upperdir)' : 'Read-Only (lowerdir)'}
              </Badge>
              <span className="font-mono text-[10px] text-muted-foreground">{selected.size}</span>
            </div>
            <CardTitle className="pt-1 font-mono text-xs">{selected.instruction}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 text-xs">
            <p className="leading-relaxed text-muted-foreground">{selected.description}</p>
            <div className="rounded border border-border bg-surface p-2.5 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Cache / Lifecycle Behavior
              </div>
              <div className="font-mono text-[11px] text-foreground">{selected.cacheHint}</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
