import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type PortMode = 'public' | 'localhost' | 'random';

const MODES: Record<
  PortMode,
  {
    flag: string;
    hostBind: string;
    reachableFrom: string;
    explanation: string;
  }
> = {
  public: {
    flag: '-p 8080:80',
    hostBind: '0.0.0.0:8080 -> 172.17.0.2:80',
    reachableFrom: 'All host network interfaces (LAN / public IP + localhost)',
    explanation:
      'Binds port 8080 on every host network interface (0.0.0.0) and uses iptables DNAT to forward packets to container port 80.',
  },
  localhost: {
    flag: '-p 127.0.0.1:8080:80',
    hostBind: '127.0.0.1:8080 -> 172.17.0.2:80',
    reachableFrom: 'Only processes on the same host (loopback only)',
    explanation:
      'Restricts published port 8080 to loopback (127.0.0.1), preventing external network callers from bypassing your reverse proxy.',
  },
  random: {
    flag: '-P (Publish All EXPOSEd)',
    hostBind: '0.0.0.0:32768 -> 172.17.0.2:80',
    reachableFrom: 'Ephemeral host port chosen automatically',
    explanation:
      'Publishes every port declared via EXPOSE in the Dockerfile onto an ephemeral host port so parallel containers never collide.',
  },
};

export function PortMappingDiagram() {
  const [mode, setMode] = useState<PortMode>('public');
  const active = MODES[mode];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/70 px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">Port Flag Mode</span>
        <div className="flex flex-wrap gap-1.5">
          {(['public', 'localhost', 'random'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                'rounded-md border px-3 py-1 font-mono text-xs transition-colors cursor-pointer',
                mode === m
                  ? 'border-brand bg-brand text-brand-foreground font-semibold'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              )}
            >
              {MODES[m].flag}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-border bg-diagram-grid p-4 sm:p-5">
          <svg
            viewBox="0 0 640 220"
            className="w-full h-auto"
            role="img"
            aria-label="Port mapping packet flow from browser through host eth0, iptables DNAT, and docker0 bridge into container port 80"
          >
            {/* Host boundary */}
            <rect
              x="168"
              y="18"
              width="456"
              height="184"
              rx="12"
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth="1.5"
            />
            <text x="184" y="40" fill="var(--muted-foreground)" fontSize="12" fontWeight="600">
              LINUX HOST (iptables + docker0 bridge)
            </text>

            {/* Browser / Client */}
            <rect x="14" y="72" width="120" height="74" rx="8" fill="var(--card)" stroke="var(--brand)" strokeWidth="1.5" />
            <text x="74" y="102" textAnchor="middle" fill="var(--foreground)" fontSize="13" fontWeight="700">
              Client
            </text>
            <text x="74" y="124" textAnchor="middle" fill="var(--brand)" fontSize="12" fontFamily="monospace">
              {mode === 'random' ? ':32768' : ':8080'}
            </text>

            {/* Packet line 1 */}
            <path id="pm-path-1" d="M 134 109 L 194 109" stroke="var(--brand)" strokeWidth="2" strokeDasharray="5 4" />
            <circle r="4.5" fill="var(--brand)">
              <animateMotion dur="1.4s" repeatCount="indefinite" path="M 134 109 L 194 109" />
            </circle>

            {/* Host Socket / iptables */}
            <rect x="194" y="64" width="176" height="90" rx="8" fill="var(--surface)" stroke="var(--brand)" strokeWidth="1.5" />
            <text x="282" y="92" textAnchor="middle" fill="var(--foreground)" fontSize="12" fontWeight="700">
              Host NAT (iptables)
            </text>
            <text x="282" y="114" textAnchor="middle" fill="var(--brand)" fontSize="12" fontFamily="monospace">
              {mode === 'localhost' ? '127.0.0.1:8080' : mode === 'random' ? '0.0.0.0:32768' : '0.0.0.0:8080'}
            </text>
            <text x="282" y="136" textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">
              DNAT -&gt; 172.17.0.2:80
            </text>

            {/* Packet line 2 */}
            <path d="M 370 109 L 444 109" stroke="var(--success)" strokeWidth="2" strokeDasharray="5 4" />
            <circle r="4.5" fill="var(--success)">
              <animateMotion dur="1.4s" begin="0.4s" repeatCount="indefinite" path="M 370 109 L 444 109" />
            </circle>

            {/* Container */}
            <rect x="444" y="64" width="160" height="90" rx="8" fill="var(--success-subtle)" stroke="var(--success)" strokeWidth="1.5" />
            <text x="524" y="92" textAnchor="middle" fill="var(--foreground)" fontSize="13" fontWeight="700">
              Nginx Container
            </text>
            <text x="524" y="115" textAnchor="middle" fill="var(--success)" fontSize="12" fontFamily="monospace" fontWeight="700">
              172.17.0.2:80
            </text>
            <text x="524" y="136" textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">
              Private NET NS
            </text>
          </svg>
        </div>

        <div className="lg:col-span-4">
          <Card>
            <CardHeader className="border-b border-border bg-surface/60 pb-3">
              <Badge variant="brand" className="w-fit font-mono text-xs">
                {active.flag}
              </Badge>
              <CardTitle className="pt-1 text-base font-mono">{active.hostBind}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-sm">
              <p className="leading-relaxed text-prose">{active.explanation}</p>
              <div className="rounded-lg border border-border bg-surface p-3 space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Reachability
                </div>
                <div className="text-xs text-foreground">{active.reachableFrom}</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
