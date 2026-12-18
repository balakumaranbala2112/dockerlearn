import { useEffect, useState } from 'react';
import { Arrow, Container, Host, Label, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';
import { cn } from '@/lib/utils';

type PortMode = 'public' | 'localhost' | 'random';

const MODES: Record<PortMode, { flag: string; bindAddr: string; reach: string; summary: string }> = {
  public: {
    flag: '-p 8080:80',
    bindAddr: '0.0.0.0:8080',
    reach: 'All host NICs (LAN + localhost)',
    summary: 'Publishes container port 80 on every host network interface via iptables DNAT (+ docker-proxy fallback).',
  },
  localhost: {
    flag: '-p 127.0.0.1:8080:80',
    bindAddr: '127.0.0.1:8080',
    reach: 'Loopback only (blocked from external LAN)',
    summary: 'Binds host port 8080 strictly to loopback so external network callers are refused.',
  },
  random: {
    flag: '-P (Publish EXPOSE)',
    bindAddr: '0.0.0.0:32768',
    reach: 'Random free ephemeral host port',
    summary: 'Maps every Dockerfile EXPOSE port to an automatic free ephemeral port on the host.',
  },
};

const DETAILS: Record<string, HotspotDetails> = {
  client: {
    title: 'External Caller vs Same-Host Loopback',
    subtitle: 'Targets Host IP & Published Port',
    description: 'Callers never connect straight to container IPs (172.17.0.x); with -p 127.0.0.1:8080:80 only local processes on the same host can connect.',
  },
  nat: {
    title: 'Host iptables DNAT (+ docker-proxy) + docker0',
    subtitle: 'Destination NAT Rewrite',
    description: 'Linux netfilter PREROUTING/DOCKER DNAT rewrites incoming external packets to 172.17.0.2:80; docker-proxy handles loopback userland forwarding when needed.',
    cliCommand: 'docker port web',
  },
  container: {
    title: 'App Inside Container (:80)',
    subtitle: 'Must Listen on 0.0.0.0:80',
    description: 'If the app binds only to 127.0.0.1 inside the container, forwarded bridge packets arriving on eth0 are refused.',
    cliCommand: 'docker run -d -p 8080:80 nginx',
  },
};

const STEPS = [
  { title: '1. EXPOSE alone publishes zero ports', description: 'Dockerfile EXPOSE documents the port, while runtime -p HOST:CONTAINER creates the real host listener.' },
  { title: '2. iptables DNAT rewrites destination', description: 'Incoming packets hitting the host port are rewritten by Linux netfilter (or docker-proxy on loopback) to the container IP.' },
  { title: '3. veth0 delivers packet to app on 0.0.0.0', description: 'Packets cross the virtual Ethernet pair into the container namespace where the app listens on 0.0.0.0:80.' },
];

export function PortMappingSvg() {
  const isCompact = useIsCompactDiagram();
  const [mode, setMode] = useState<PortMode>('public');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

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
    }, 2400);
    return () => window.clearInterval(t);
  }, [playing]);

  const active = MODES[mode];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
        {(['public', 'localhost', 'random'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              'min-h-[36px] rounded-full px-4 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer',
              mode === m
                ? 'bg-brand text-brand-foreground'
                : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            {MODES[m].flag}
          </button>
        ))}
      </div>

      {isCompact ? (
        <CompactVerticalDiagram
          ariaLabel="Port mapping packet flow"
          nodes={[
            {
              id: 'client',
              label: mode === 'localhost' ? 'Same-Host Caller (External blocked)' : 'External Caller',
              sublabel: mode === 'random' ? 'Requests :32768' : mode === 'localhost' ? '127.0.0.1:8080 only' : 'Requests :8080',
              icon: 'terminal',
              arrowLabel: mode === 'localhost' ? 'loopback TCP' : 'TCP',
              fill: 'var(--ch-01-subtle)',
              stroke: 'var(--ch-01)',
              accent: 'var(--ch-01)',
              active: step === 0,
              onClick: () => setSelected('client'),
            },
            { id: 'nat', label: 'iptables DNAT + docker-proxy', sublabel: active.bindAddr, icon: 'network', arrowLabel: 'veth0', fill: 'var(--ch-05-subtle)', stroke: 'var(--ch-05)', accent: 'var(--ch-05)', active: step === 1, onClick: () => setSelected('nat') },
            { id: 'container', label: 'Container 0.0.0.0:80', sublabel: '172.17.0.2 NET ns', icon: 'container', dashed: true, fill: 'var(--brand-subtle)', stroke: 'var(--brand)', accent: 'var(--brand)', active: step === 2, onClick: () => setSelected('container') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 318" className="h-auto w-full select-none" role="img" aria-label="Docker port mapping packet flow">
        <SvgArrowDefs />

        <Layer
          x={24}
          y={94}
          width={184}
          height={88}
          label={mode === 'localhost' ? 'External LAN' : 'External Caller'}
          sublabel={mode === 'random' ? 'Requests :32768' : mode === 'localhost' ? 'Blocked by 127.0.0.1' : 'Requests :8080'}
          fill={mode === 'localhost' ? 'var(--danger-subtle)' : 'var(--ch-01-subtle)'}
          stroke={mode === 'localhost' ? 'var(--danger)' : 'var(--ch-01)'}
          accent={mode === 'localhost' ? 'var(--danger)' : 'var(--ch-01)'}
          icon="terminal"
          active={step === 0}
          onClick={() => setSelected('client')}
        />
        <Arrow
          x1={208}
          y1={138}
          x2={278}
          y2={138}
          label={mode === 'localhost' ? 'Blocked' : 'TCP'}
          dashed={mode === 'localhost'}
          color={mode === 'localhost' ? 'var(--danger)' : 'var(--brand)'}
          active={step >= 0}
          animatePacket={playing && mode !== 'localhost'}
        />

        <Host x={282} y={24} width={672} height={224} title="Linux Host" subtitle={active.reach}>
          <Layer
            x={306}
            y={82}
            width={254}
            height={102}
            label={mode === 'localhost' ? 'Localhost -> docker-proxy' : 'iptables DNAT + docker-proxy'}
            sublabel={`Bind: ${active.bindAddr}`}
            sizeLabel="NAT"
            fill="var(--ch-05-subtle)"
            stroke="var(--ch-05)"
            accent="var(--ch-05)"
            icon="network"
            active={step === 1}
            onClick={() => setSelected('nat')}
          />

          <Arrow x1={560} y1={133} x2={652} y2={133} label="veth0" active={step >= 1} animatePacket={playing} color="var(--ch-05)" />

          <Container
            x={656}
            y={76}
            width={272}
            height={114}
            title="Nginx (0.0.0.0:80)"
            subtitle="172.17.0.2 inside NET namespace"
            writableLabel="eth0 -> :80"
            active={step === 2}
            onClick={() => setSelected('container')}
          />
        </Host>

        <Label fromX={433} fromY={186} toX={433} toY={268} title={active.summary} align="center" color="var(--brand)" />
      </svg>
      )}

      <FloatingNodeCallout node={selected ? DETAILS[selected] : null} onClose={() => setSelected(null)} />
      <StepControls
        steps={STEPS}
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
