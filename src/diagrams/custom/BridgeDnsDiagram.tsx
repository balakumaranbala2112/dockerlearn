import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function BridgeDnsDiagram() {
  const [networkType, setNetworkType] = useState<'custom' | 'default'>('custom');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/70 px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">Bridge Network Type</span>
        <div className="inline-flex rounded-md border border-border bg-background p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setNetworkType('custom')}
            className={cn(
              'rounded px-3 py-1 font-medium cursor-pointer',
              networkType === 'custom'
                ? 'bg-brand text-brand-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            User-Defined Bridge (DNS Enabled)
          </button>
          <button
            type="button"
            onClick={() => setNetworkType('default')}
            className={cn(
              'rounded px-3 py-1 font-medium cursor-pointer',
              networkType === 'default'
                ? 'bg-warning text-brand-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Default docker0 (IP Only)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-border bg-diagram-grid p-4 sm:p-5">
          <svg
            viewBox="0 0 640 250"
            className="w-full h-auto"
            role="img"
            aria-label="Docker bridge network topology comparing automatic DNS resolution on user-defined bridge versus IP-only on default docker0"
          >
            <rect x="16" y="16" width="608" height="218" rx="12" fill="var(--card)" stroke="var(--border)" strokeWidth="1.5" />
            <text x="32" y="38" fill="var(--muted-foreground)" fontSize="12" fontWeight="700">
              {networkType === 'custom' ? 'USER-DEFINED BRIDGE: app-net (172.20.0.0/16)' : 'DEFAULT BRIDGE: docker0 (172.17.0.0/16)'}
            </text>

            {/* DNS Box */}
            <rect
              x="220"
              y="52"
              width="200"
              height="56"
              rx="8"
              fill={networkType === 'custom' ? 'var(--brand-subtle)' : 'var(--warning-subtle)'}
              stroke={networkType === 'custom' ? 'var(--brand)' : 'var(--warning)'}
              strokeWidth="1.5"
            />
            <text x="320" y="76" textAnchor="middle" fill="var(--foreground)" fontSize="12" fontWeight="700">
              {networkType === 'custom' ? 'Embedded DNS (127.0.0.11)' : 'No Name Resolution'}
            </text>
            <text x="320" y="96" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12" fontFamily="monospace">
              {networkType === 'custom' ? 'db -> 172.20.0.3' : 'ping db -> NXDOMAIN'}
            </text>

            {/* API Container */}
            <rect x="36" y="138" width="190" height="76" rx="8" fill="var(--surface)" stroke="var(--brand)" strokeWidth="1.5" />
            <text x="131" y="164" textAnchor="middle" fill="var(--foreground)" fontSize="13" fontWeight="700">
              api container
            </text>
            <text x="131" y="184" textAnchor="middle" fill="var(--brand)" fontSize="12" fontFamily="monospace">
              {networkType === 'custom' ? '172.20.0.2' : '172.17.0.2'}
            </text>
            <text x="131" y="202" textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">
              Calls: mongodb://db:27017
            </text>

            {/* DB Container */}
            <rect x="414" y="138" width="190" height="76" rx="8" fill="var(--surface)" stroke="var(--success)" strokeWidth="1.5" />
            <text x="509" y="164" textAnchor="middle" fill="var(--foreground)" fontSize="13" fontWeight="700">
              db container
            </text>
            <text x="509" y="184" textAnchor="middle" fill="var(--success)" fontSize="12" fontFamily="monospace">
              {networkType === 'custom' ? '172.20.0.3' : '172.17.0.3'}
            </text>
            <text x="509" y="202" textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">
              Port 27017 (Internal)
            </text>

            {/* DNS query arc */}
            <path d="M 150 138 L 245 108" stroke={networkType === 'custom' ? 'var(--brand)' : 'var(--warning)'} strokeWidth="2" strokeDasharray="4 4" />
            {networkType === 'custom' && (
              <>
                <path d="M 226 176 L 414 176" stroke="var(--success)" strokeWidth="2.2" />
                <circle r="4.5" fill="var(--success)">
                  <animateMotion dur="1.5s" repeatCount="indefinite" path="M 226 176 L 414 176" />
                </circle>
              </>
            )}
          </svg>
        </div>

        <div className="lg:col-span-4">
          <Card>
            <CardHeader className="border-b border-border bg-surface/60 pb-3">
              <Badge variant={networkType === 'custom' ? 'brand' : 'warning'} className="w-fit text-xs">
                {networkType === 'custom' ? 'Recommended' : 'Legacy Default'}
              </Badge>
              <CardTitle className="pt-1 text-base">
                {networkType === 'custom' ? 'Automatic Service DNS' : 'IP-Only Communication'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-sm text-prose">
              <p>
                {networkType === 'custom'
                  ? 'Every container on a user-defined bridge receives /etc/resolv.conf pointing to 127.0.0.11, resolving container names and network aliases automatically.'
                  : 'Containers on the default docker0 bridge can only reach each other by unstable container IP addresses—not by container name.'}
              </p>
              <pre className="overflow-x-auto rounded border border-code-border bg-code-bg p-2.5 font-mono text-xs text-foreground">
                {networkType === 'custom'
                  ? 'docker network create app-net\ndocker run --network app-net --name db mongo:7'
                  : 'docker run --name db mongo:7  # default docker0'}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
