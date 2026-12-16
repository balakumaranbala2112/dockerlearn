import { useState } from 'react';
import { Trash2, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function StorageMountsDiagram() {
  const [removed, setRemoved] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/70 px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">
          Lifecycle Test: What survives <code>docker rm -f my-app</code>?
        </span>
        <Button
          type="button"
          variant={removed ? 'outline' : 'brand'}
          size="sm"
          className="h-8 text-xs"
          onClick={() => setRemoved((r) => !r)}
        >
          {removed ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Container
            </>
          ) : (
            <>
              <Trash2 className="h-3.5 w-3.5" />
              Simulate docker rm
            </>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className={removed ? 'border-danger/50 bg-danger-subtle/30 opacity-75' : ''}>
          <CardHeader className="pb-2">
            <Badge variant="outline" className="w-fit text-xs">
              Upperdir (No Mount)
            </Badge>
            <CardTitle className="text-sm">Container Writable Layer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-prose">
            <p className="font-mono text-muted-foreground">/app/uploads/*</p>
            <p>
              {removed
                ? 'DELETED permanently when container was removed.'
                : 'Stored inside OverlayFS upperdir tied to this container instance.'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-success/45 bg-success-subtle/25">
          <CardHeader className="pb-2">
            <Badge variant="success" className="w-fit text-xs">
              Named Volume
            </Badge>
            <CardTitle className="text-sm">Docker-Managed Storage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-prose">
            <p className="font-mono text-muted-foreground">/var/lib/docker/volumes/pgdata</p>
            <p>
              {removed
                ? 'SURVIVES! Ready to attach to a replacement or upgraded container.'
                : 'Best for databases (MongoDB, PostgreSQL) with native I/O speed.'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-brand/45 bg-brand-subtle/25">
          <CardHeader className="pb-2">
            <Badge variant="brand" className="w-fit text-xs">
              Bind Mount
            </Badge>
            <CardTitle className="text-sm">Host Folder Mapping</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-prose">
            <p className="font-mono text-muted-foreground">./src -&gt; /app/src</p>
            <p>
              {removed
                ? 'SURVIVES! Lives directly in your host project folder.'
                : 'Ideal for live code hot-reload and injecting local config files.'}
            </p>
          </CardContent>
        </Card>

        <Card className={removed ? 'border-warning/50 bg-warning-subtle/30 opacity-75' : ''}>
          <CardHeader className="pb-2">
            <Badge variant="warning" className="w-fit text-xs">
              tmpfs Mount
            </Badge>
            <CardTitle className="text-sm">Host Volatile RAM</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-prose">
            <p className="font-mono text-muted-foreground">/run/secrets (RAM only)</p>
            <p>
              {removed
                ? 'WIPED from RAM immediately when container stopped.'
                : 'Never written to host disk; used for sensitive transient tokens.'}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
