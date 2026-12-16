import { useState } from 'react';
import { Lock, Pencil, Layers, Eye, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type CowAction = 'idle' | 'read' | 'write' | 'delete';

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
    size: '0 B initial',
    writable: true,
    cacheHint: 'Discarded on docker rm',
    description:
      'Mounted by OverlayFS atop the read-only image layers. Reads hit lowerdir directly; modifying an existing file triggers Copy-on-Write (copy-up) into this layer.',
  },
  {
    id: 'layer-5',
    instruction: 'COPY . .',
    digest: 'sha256:9f3a...1c4e',
    size: '4.2 MB',
    writable: false,
    cacheHint: 'Rebuilt on code edits',
    description:
      'Copies application source files last so code edits never invalidate the dependency layer beneath.',
  },
  {
    id: 'layer-4',
    instruction: 'RUN npm ci --omit=dev',
    digest: 'sha256:4b12...88d1',
    size: '68.4 MB',
    writable: false,
    cacheHint: 'Cached unless lockfile changes',
    description:
      'Installs production Node.js packages and commits the filesystem diff as an immutable read-only layer.',
  },
  {
    id: 'layer-3',
    instruction: 'COPY package*.json ./',
    digest: 'sha256:7d09...5a32',
    size: '48 KB',
    writable: false,
    cacheHint: 'Cache boundary',
    description:
      'Separating dependency manifests from app source maximizes BuildKit layer cache hits.',
  },
  {
    id: 'layer-1',
    instruction: 'FROM node:22-alpine',
    digest: 'sha256:a18c...30f9',
    size: '49.1 MB',
    writable: false,
    cacheHint: 'Shared base across containers',
    description:
      'Base Alpine + Node.js runtime layers stored once on disk and shared across every container running from this image.',
  },
];

export function ImageLayersDiagram() {
  const [selectedId, setSelectedId] = useState<string>('upperdir');
  const [cowAction, setCowAction] = useState<CowAction>('idle');

  const selected = IMAGE_LAYERS.find((l) => l.id === selectedId) ?? IMAGE_LAYERS[0];

  const actionNote =
    cowAction === 'read'
      ? 'Zero-copy Read: Container reads /app/config.json straight from read-only lowerdir page cache.'
      : cowAction === 'write'
      ? 'Copy-on-Write (copy-up): OverlayFS copies /app/config.json from lowerdir into upperdir, then writes changes only to upperdir. Original image stays untouched!'
      : cowAction === 'delete'
      ? 'Whiteout Deletion: OverlayFS creates a 0-byte whiteout marker (.wh.config.json) in upperdir hiding the file without mutating the read-only image.'
      : 'Select an operation above to watch how OverlayFS handles reads, edits, and deletes.';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/70 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <Layers className="h-4 w-4 text-brand" />
          <span>OverlayFS Copy-on-Write Action</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            variant={cowAction === 'read' ? 'brand' : 'outline'}
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              setCowAction('read');
              setSelectedId('layer-5');
            }}
          >
            <Eye className="h-3.5 w-3.5" />
            Read File
          </Button>
          <Button
            type="button"
            variant={cowAction === 'write' ? 'brand' : 'outline'}
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              setCowAction('write');
              setSelectedId('upperdir');
            }}
          >
            <Pencil className="h-3.5 w-3.5" />
            Modify File (Copy-Up)
          </Button>
          <Button
            type="button"
            variant={cowAction === 'delete' ? 'brand' : 'outline'}
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              setCowAction('delete');
              setSelectedId('upperdir');
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete File (Whiteout)
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-brand/25 bg-brand-subtle/35 px-4 py-2.5 text-sm text-prose">
        {actionNote}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-border bg-diagram-grid p-4 sm:p-5 space-y-2.5">
          {IMAGE_LAYERS.map((layer) => {
            const isSelected = layer.id === selectedId;
            const isActiveTarget =
              (cowAction === 'write' || cowAction === 'delete') && layer.writable;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setSelectedId(layer.id)}
                className={cn(
                  'flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-left transition-all cursor-pointer',
                  layer.writable
                    ? 'border-dashed border-brand/70 bg-brand-subtle/35'
                    : 'border-border bg-card',
                  (isSelected || isActiveTarget) && 'ring-2 ring-brand/30 border-brand'
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {layer.writable ? (
                    <Pencil className="h-4 w-4 shrink-0 text-brand" />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-mono text-xs font-semibold text-foreground">
                      {layer.instruction}
                    </div>
                    <div className="truncate font-mono text-xs text-muted-foreground">
                      {layer.writable && cowAction === 'write'
                        ? 'copy-up: /app/config.json copied & modified in upperdir'
                        : layer.writable && cowAction === 'delete'
                        ? 'whiteout: .wh.config.json hides lowerdir file'
                        : layer.cacheHint}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs text-muted-foreground">{layer.digest}</span>
                  <Badge variant={layer.writable ? 'brand' : 'secondary'} className="font-mono text-xs">
                    {layer.writable && cowAction === 'write' ? '12 KB (RW)' : layer.size}
                  </Badge>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-4">
          <Card>
            <CardHeader className="border-b border-border bg-surface/60 pb-3">
              <div className="flex items-center justify-between">
                <Badge variant={selected.writable ? 'brand' : 'outline'} className="font-mono text-xs">
                  {selected.writable ? 'Read-Write (upperdir)' : 'Read-Only (lowerdir)'}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">{selected.size}</span>
              </div>
              <CardTitle className="pt-1 font-mono text-sm">{selected.instruction}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-sm">
              <p className="leading-relaxed text-prose">{selected.description}</p>
              <div className="rounded-lg border border-border bg-surface p-3 space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Cache / Lifecycle Behavior
                </div>
                <div className="font-mono text-xs text-foreground">{selected.cacheHint}</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
