import { useEffect, useState } from 'react';
import { DiagramDefs, RegionBox, TechConnector, TechNode } from '../diagramKit';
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
    reach: 'Loopback only (LAN refused)',
    summary: 'Binds host port 8080 strictly to 127.0.0.1 loopback so external network callers are blocked.',
  },
  random: {
    flag: '-P (Publish EXPOSE)',
    bindAddr: '0.0.0.0:32768',
    reach: 'Auto ephemeral host port',
    summary: 'Maps every Dockerfile EXPOSE port to an available ephemeral port on the host.',
  },
};

const DETAILS: Record<string, HotspotDetails> = {
  client: {
    title: 'External Caller vs Same-Host Caller',
    subtitle: 'Targets Host IP & Published Port',
    description:
      'Browsers never connect straight to internal bridge IPs (172.17.0.x); with -p 127.0.0.1:8080:80 only local processes on the same host succeed.',
  },
  nat: {
    title: 'iptables PREROUTING DNAT + docker-proxy',
    subtitle: 'Destination Address & Port Rewrite',
    description:
      'Linux netfilter DNAT rewrites incoming external packets from <Host>:8080 to 172.17.0.2:80; docker-proxy handles loopback hairpin forwarding.',
    cliCommand: 'docker port web',
  },
  veth: {
    title: 'docker0 Bridge + veth0 Pair',
    subtitle: 'Virtual Ethernet Cable Crossing Namespaces',
    description:
      'Frames leave docker0 on the host side and enter eth0 inside the container NET namespace.',
  },
  container: {
    title: 'App Listener Inside Container (0.0.0.0:80)',
    subtitle: 'Never Bind 127.0.0.1 Inside Containers!',
    description:
      'Forwarded bridge packets arrive on container eth0. If your server binds only 127.0.0.1 instead of 0.0.0.0, Docker connections are refused.',
    cliCommand: 'docker run -d -p 8080:80 nginx',
  },
};

const STEPS = [
  {
    title: '1. EXPOSE alone publishes zero ports',
    description: 'Dockerfile EXPOSE documents the internal port; `-p HOST:CONTAINER` opens the real host listener.',
  },
  {
    title: '2. iptables DNAT rewrites destination IP/port',
    description: 'Host netfilter rewrites packets arriving on the published port to container eth0 IP `172.17.0.2:80`.',
  },
  {
    title: '3. veth0 delivers packet to app listening on 0.0.0.0:80',
    description: 'Packets cross the veth cable into container eth0. Binding `0.0.0.0` (not `127.0.0.1`) accepts traffic.',
  },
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
                : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground',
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
              label: mode === 'localhost' ? 'External LAN Blocked (Localhost OK)' : 'External Caller',
              sublabel: mode === 'random' ? 'Hits :32768' : mode === 'localhost' ? '127.0.0.1:8080 only' : 'Hits :8080',
              icon: 'terminal',
              arrowLabel: mode === 'localhost' ? 'loopback TCP' : 'TCP SYN',
              fill: 'var(--ch-01-subtle)',
              stroke: 'var(--ch-01)',
              accent: 'var(--ch-01)',
              active: step === 0,
              onClick: () => setSelected('client'),
            },
            {
              id: 'nat',
              label: 'iptables DNAT + docker0 + veth',
              sublabel: active.bindAddr,
              icon: 'network',
              arrowLabel: '172.17.0.2:80',
              fill: 'var(--ch-05-subtle)',
              stroke: 'var(--ch-05)',
              accent: 'var(--ch-05)',
              active: step === 1,
              onClick: () => setSelected('nat'),
            },
            {
              id: 'container',
              label: 'Container App (0.0.0.0:80)',
              sublabel: '127.0.0.1 would refuse bridge packets',
              icon: 'container',
              dashed: true,
              fill: 'var(--brand-subtle)',
              stroke: 'var(--brand)',
              accent: 'var(--brand)',
              active: step === 2,
              onClick: () => setSelected('container'),
            },
          ]}
        />
      ) : (
        <svg viewBox="0 0 980 350" className="h-auto w-full select-none" role="img" aria-label="Docker port mapping packet flow from host NIC through DNAT and veth0 to container">
          <DiagramDefs idPrefix="pm-d" />

          {/* External LAN & Localhost Sources */}
          <TechNode
            x={16}
            y={56}
            width={186}
            height={74}
            title={mode === 'localhost' ? 'External LAN Caller' : 'External Browser / LAN'}
            subtitle={mode === 'random' ? 'Requests <host>:32768' : mode === 'localhost' ? 'Refused by 127.0.0.1 bind' : 'Requests <host>:8080'}
            glyph="user"
            accent={mode === 'localhost' ? 'var(--danger)' : 'var(--ch-01)'}
            active={step === 0}
            onClick={() => setSelected('client')}
          />
          <TechNode
            x={16}
            y={178}
            width={186}
            height={74}
            title="Same-Host Terminal"
            subtitle={mode === 'random' ? 'curl localhost:32768' : 'curl localhost:8080'}
            glyph="cli"
            accent="var(--ch-06)"
            active={step === 0}
            onClick={() => setSelected('client')}
          />

          <TechConnector
            d="M 202 93 L 266 116"
            variant={mode === 'localhost' ? 'dashed' : 'solid'}
            label={mode === 'localhost' ? 'Blocked' : 'TCP SYN'}
            labelX={234}
            labelY={88}
            color={mode === 'localhost' ? 'var(--danger)' : 'var(--brand)'}
            active={step >= 0}
            animatePacket={playing && mode !== 'localhost'}
            idPrefix="pm-d"
          />
          <TechConnector
            d="M 202 215 L 266 215"
            label="loopback"
            labelX={234}
            labelY={198}
            color="var(--ch-06)"
            active={step >= 0}
            animatePacket={playing}
            idPrefix="pm-d"
          />

          {/* Host Network Boundary */}
          <RegionBox
            x={268}
            y={18}
            width={696}
            height={308}
            title={`Linux Host Network Stack (${active.bindAddr})`}
            subtitle={active.reach}
            stroke="var(--ch-02)"
            titleColor="var(--ch-02)"
          />

          <TechNode
            x={290}
            y={76}
            width={220}
            height={76}
            title="iptables DOCKER DNAT"
            subtitle={`Rewrites dest -> 172.17.0.2:80`}
            glyph="network"
            accent="var(--ch-05)"
            active={step === 1}
            onClick={() => setSelected('nat')}
          />
          <TechNode
            x={290}
            y={178}
            width={220}
            height={76}
            title="docker-proxy (userland)"
            subtitle={`Listens ${active.bindAddr}`}
            glyph="api"
            accent="var(--ch-05)"
            active={step === 1}
            onClick={() => setSelected('nat')}
          />

          <TechConnector
            d="M 510 114 L 568 158"
            active={step >= 1}
            animatePacket={playing && step >= 1 && mode !== 'localhost'}
            color="var(--ch-05)"
            idPrefix="pm-d"
          />
          <TechConnector
            d="M 510 216 L 568 176"
            active={step >= 1}
            animatePacket={playing && step >= 1}
            color="var(--ch-05)"
            idPrefix="pm-d"
          />

          <TechNode
            x={570}
            y={128}
            width={118}
            height={78}
            title="docker0"
            subtitle="veth0 cable"
            glyph="network"
            accent="var(--ch-05)"
            active={step >= 1}
            onClick={() => setSelected('veth')}
          />

          <TechConnector
            d="M 688 167 L 732 167"
            label="veth"
            labelX={710}
            labelY={150}
            active={step === 2}
            animatePacket={playing && step === 2}
            idPrefix="pm-d"
          />

          {/* Container NET Namespace */}
          <RegionBox
            x={734}
            y={56}
            width={212}
            height={244}
            title="Container NET ns"
            subtitle="eth0: 172.17.0.2"
            borderStyle="dashed"
            stroke="var(--brand)"
            titleColor="var(--brand)"
          />
          <TechNode
            x={748}
            y={96}
            width={184}
            height={82}
            title="App on 0.0.0.0:80"
            subtitle="Accepts packets from eth0!"
            badge="OK"
            glyph="container"
            dashed
            accent="var(--brand)"
            fill="var(--brand-subtle)"
            active={step === 2}
            onClick={() => setSelected('container')}
          />
          <TechNode
            x={748}
            y={196}
            width={184}
            height={78}
            title="127.0.0.1:80 Trap"
            subtitle="Refuses external bridge eth0"
            glyph="lock"
            accent="var(--danger)"
            onClick={() => setSelected('container')}
          />

          <text x="290" y="302" fill="var(--muted-foreground)" fontSize="13" fontFamily="var(--font-diagram)">
            Rule: Always bind servers inside containers to 0.0.0.0:&lt;port&gt;, never localhost/127.0.0.1.
          </text>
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
