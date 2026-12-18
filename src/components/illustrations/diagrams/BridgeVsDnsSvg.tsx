import { useEffect, useState } from 'react';
import { Arrow, Container, GroupRegion, Label, Layer, Network, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';
import { cn } from '@/lib/utils';

const DETAILS: Record<string, HotspotDetails> = {
  docker0: {
    title: 'Default Bridge (docker0)',
    subtitle: '172.17.0.0/16 · No Embedded DNS',
    description:
      'Legacy default network where containers share one flat subnet and can only talk using fragile IP addresses.',
    cliCommand: 'docker network inspect bridge',
  },
  dns: {
    title: 'Embedded Docker DNS (127.0.0.11)',
    subtitle: 'Automatic Container Name Resolution',
    description:
      'User-defined bridges mount Docker’s local DNS resolver at 127.0.0.11 inside every attached container.',
    cliCommand: 'docker exec api nslookup db',
  },
  userBridge: {
    title: 'User-Defined Bridge (app-net)',
    subtitle: '172.20.0.0/16 · Auto-Isolated',
    description:
      'Resolves --name and --network-alias cleanly and blocks packet leakage from unrelated bridges via iptables.',
    cliCommand: 'docker network create app-net',
  },
};

const STEPS = [
  {
    mode: 'user' as const,
    title: '1. User-defined bridge resolves by service name',
    description:
      'Calling http://db:5432 hits 127.0.0.11 DNS inside the container namespace and returns the current db IP.',
  },
  {
    mode: 'default' as const,
    title: '2. Default docker0 lacks automatic DNS',
    description:
      'On the default bridge, name lookups fail so containers must hardcode ephemeral 172.17.0.x IPs.',
  },
];

export function BridgeVsDnsSvg() {
  const isCompact = useIsCompactDiagram();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const mode = STEPS[step].mode;

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setStep((s) => {
        if (s + 1 >= STEPS.length) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 2600);
    return () => window.clearInterval(t);
  }, [playing]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setStep(0)}
          className={cn(
            'min-h-[36px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
            mode === 'user'
              ? 'bg-brand text-brand-foreground'
              : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground'
          )}
        >
          User-Defined Bridge (Recommended)
        </button>
        <button
          type="button"
          onClick={() => setStep(1)}
          className={cn(
            'min-h-[36px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
            mode === 'default'
              ? 'bg-brand text-brand-foreground'
              : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground'
          )}
        >
          Default docker0 Bridge
        </button>
      </div>

      {isCompact ? (
        <CompactVerticalDiagram
          ariaLabel="Default vs user-defined bridge DNS"
          nodes={
            mode === 'user'
              ? [
                  {
                    id: 'api',
                    label: 'api container',
                    sublabel: '1. Resolves "db" via DNS 127.0.0.11',
                    icon: 'container',
                    arrowLabel: 'DNS returns 172.20.0.3',
                    fill: 'var(--brand-subtle)',
                    stroke: 'var(--brand)',
                    accent: 'var(--brand)',
                    active: true,
                    onClick: () => setSelected('userBridge'),
                  },
                  {
                    id: 'dns',
                    label: 'User Bridge (app-net)',
                    sublabel: 'Embedded DNS 127.0.0.11 -> 172.20.0.3',
                    icon: 'network',
                    arrowLabel: 'Direct TCP :5432',
                    fill: 'var(--success-subtle)',
                    stroke: 'var(--success)',
                    accent: 'var(--success)',
                    active: true,
                    onClick: () => setSelected('dns'),
                  },
                  {
                    id: 'db',
                    label: 'db (Postgres)',
                    sublabel: '172.20.0.3:5432',
                    icon: 'server',
                    fill: 'var(--ch-05-subtle)',
                    stroke: 'var(--ch-05)',
                    accent: 'var(--ch-05)',
                    active: true,
                    onClick: () => setSelected('userBridge'),
                  },
                ]
              : [
                  {
                    id: 'api-d',
                    label: 'api container',
                    sublabel: 'db hostname FAILS',
                    icon: 'container',
                    arrowLabel: 'No DNS',
                    fill: 'var(--danger-subtle)',
                    stroke: 'var(--danger)',
                    accent: 'var(--danger)',
                    onClick: () => setSelected('docker0'),
                  },
                  {
                    id: 'res-d',
                    label: 'Host /etc/resolv.conf',
                    sublabel: 'Default docker0',
                    icon: 'branch',
                    arrowLabel: 'IP only',
                    fill: 'var(--surface)',
                    stroke: 'var(--muted-foreground)',
                    accent: 'var(--muted-foreground)',
                    onClick: () => setSelected('docker0'),
                  },
                  {
                    id: 'db-d',
                    label: 'db (172.17.0.3)',
                    sublabel: 'IP shifts on restart',
                    icon: 'server',
                    fill: 'var(--surface-elevated)',
                    stroke: 'var(--border)',
                    onClick: () => setSelected('docker0'),
                  },
                ]
          }
        />
      ) : (
        <svg
          viewBox="0 0 980 392"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Default bridge vs user-defined bridge with embedded DNS"
        >
          <SvgArrowDefs />

          {mode === 'user' ? (
            <g>
              {/* Embedded DNS Resolver above bridge control path */}
              <Layer
                x={338}
                y={12}
                width={304}
                height={74}
                label="Docker DNS · 127.0.0.11"
                sublabel="Resolves db -> 172.20.0.3 (external queries -> upstream)"
                fill="var(--success-subtle)"
                stroke="var(--success)"
                accent="var(--success)"
                icon="network"
                active
                onClick={() => setSelected('dns')}
              />

              <GroupRegion
                x={12}
                y={104}
                width={956}
                height={224}
                title="Bridge Network: app-net"
                subtitle="172.20.0.0/16"
                stroke="var(--ch-05)"
                titleColor="var(--ch-05)"
                fill="var(--surface)"
                fillOpacity={0.22}
              />

              {/* Bidirectional DNS lookup between api and 127.0.0.11 */}
              <Arrow
                x1={142}
                y1={148}
                x2={332}
                y2={56}
                label="1. DNS lookup: db?"
                dashed
                bidirectional
                animatePacket={playing}
                color="var(--success)"
              />

              <Container
                x={32}
                y={148}
                width={230}
                height={106}
                title="api container"
                subtitle="Connects to db:5432"
                writableLabel="172.20.0.2"
                active
                onClick={() => setSelected('userBridge')}
              />

              {/* Direct L2 container-to-container TCP traffic across the bridge */}
              <Arrow
                x1={262}
                y1={201}
                x2={710}
                y2={201}
                label="2. Direct TCP :5432 (172.20.0.2 -> 172.20.0.3)"
                animatePacket={playing}
                color="var(--ch-05)"
              />

              <Container
                x={716}
                y={148}
                width={230}
                height={106}
                title="db (Postgres)"
                subtitle="--name db on app-net"
                writableLabel="172.20.0.3"
                active
                onClick={() => setSelected('userBridge')}
              />

              <Network
                x={32}
                y={268}
                width={914}
                height={46}
                label="User-Defined Bridge: app-net (isolated from other bridges)"
                subnet="172.20.0.0/16"
              />
              <Label
                fromX={489}
                fromY={314}
                toX={489}
                toY={346}
                title="Control-plane DNS lookup is separate from direct TCP packets over app-net"
                subtitle="No DNS proxy bottleneck on database traffic"
                align="center"
                color="var(--success)"
              />
            </g>
          ) : (
            <g>
              <Layer
                x={338}
                y={12}
                width={304}
                height={74}
                label="Host /etc/resolv.conf"
                sublabel="External DNS only (no container name records)"
                fill="var(--danger-subtle)"
                stroke="var(--danger)"
                accent="var(--danger)"
                icon="branch"
                onClick={() => setSelected('docker0')}
              />

              <Arrow
                x1={142}
                y1={148}
                x2={332}
                y2={56}
                label="db lookup NXDOMAIN"
                dashed
                color="var(--danger)"
              />

              <Container
                x={32}
                y={148}
                width={230}
                height={106}
                title="api container"
                subtitle="db hostname FAILS"
                writableLabel="172.17.0.2"
                onClick={() => setSelected('docker0')}
              />

              <Arrow
                x1={262}
                y1={201}
                x2={710}
                y2={201}
                label="Manual IP only (172.17.0.3:5432)"
                dashed
                color="var(--danger)"
              />

              <Container
                x={716}
                y={148}
                width={230}
                height={106}
                title="db (Postgres)"
                subtitle="IP shifts on restart"
                writableLabel="172.17.0.3"
                onClick={() => setSelected('docker0')}
              />

              <Network
                x={32}
                y={268}
                width={914}
                height={46}
                label="Legacy Default Bridge: docker0 (flat shared bridge)"
                subnet="172.17.0.0/16"
              />
              <Label
                fromX={489}
                fromY={314}
                toX={489}
                toY={346}
                title="Always create a user-defined bridge"
                subtitle="docker network create app-net"
                align="center"
                color="var(--danger)"
              />
            </g>
          )}
        </svg>
      )}

      <FloatingNodeCallout
        node={selected ? DETAILS[selected] : null}
        onClose={() => setSelected(null)}
      />
      <StepControls
        steps={STEPS.map((s) => ({ title: s.title, description: s.description }))}
        currentStep={step}
        onSelectStep={setStep}
        isPlaying={playing}
        onTogglePlay={() => setPlaying((p) => !p)}
        onReset={() => {
          setPlaying(false);
          setStep(0);
          setSelected(null);
        }}
      />
    </div>
  );
}
