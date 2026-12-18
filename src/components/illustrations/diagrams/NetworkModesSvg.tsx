import { useEffect, useState } from 'react';
import { Arrow, Container, Host, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  bridge: {
    title: 'Bridge Driver (Default & User-Defined)',
    subtitle: 'Virtual eth0 + veth Pair + NAT',
    description: 'Each container receives an isolated network namespace bridged to the host kernel via iptables NAT.',
    cliCommand: 'docker network create app-net',
  },
  host: {
    title: 'Host Driver (--network host)',
    subtitle: 'Shares Host NIC Directly (Linux)',
    description: 'Zero NAT latency because the container binds directly to host eth0 ports; two apps cannot bind the same port.',
    cliCommand: 'docker run --network host nginx',
  },
  none: {
    title: 'None Driver (--network none)',
    subtitle: '100% Offline Loopback Only',
    description: 'Removes all external network interfaces except 127.0.0.1 for untrusted offline batch workers.',
    cliCommand: 'docker run --network none alpine',
  },
  overlay: {
    title: 'Overlay Driver (Swarm / Multi-Host)',
    subtitle: 'VXLAN Tunnel Across Nodes',
    description: 'Encapsulates container packets over UDP VXLAN tunnels so containers on different Linux hosts talk transparently.',
    cliCommand: 'docker network create -d overlay mesh',
  },
};

const STEPS = [
  { title: '1. Bridge isolates per-host stacks', description: 'Most apps run on user-defined bridge networks with private IPs, DNS, and port publishing.' },
  { title: '2. Host bypasses virtual bridge NAT', description: 'High-throughput Linux proxies or telemetry agents use --network host to share host NIC sockets directly.' },
  { title: '3. None & Overlay cover extremes', description: '--network none enforces total network air-gapping, while overlay spans multiple Docker hosts via VXLAN.' },
];

export function NetworkModesSvg() {
  const isCompact = useIsCompactDiagram();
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

  return (
    <div>
      {isCompact ? (
        <CompactVerticalDiagram
          ariaLabel="Bridge, Host, None and Overlay networks"
          hideArrows
          nodes={[
            { id: 'bridge', label: 'Bridge Mode', sublabel: 'veth0 + NAT + 127.0.0.11 DNS', icon: 'network', fill: 'var(--ch-05-subtle)', stroke: 'var(--ch-05)', accent: 'var(--ch-05)', active: step === 0, onClick: () => setSelected('bridge') },
            { id: 'host', label: 'Host Mode', sublabel: 'Shares host eth0 (no NAT)', icon: 'host', fill: 'var(--ch-01-subtle)', stroke: 'var(--ch-01)', accent: 'var(--ch-01)', active: step === 1, onClick: () => setSelected('host') },
            { id: 'none', label: 'None (--network none)', sublabel: 'Offline 127.0.0.1 only', icon: 'shield', locked: true, fill: 'var(--ch-08-subtle)', stroke: 'var(--ch-08)', accent: 'var(--ch-08)', active: step === 2, onClick: () => setSelected('none') },
            { id: 'overlay', label: 'Overlay (Multi-Host)', sublabel: 'Encrypted VXLAN mesh', icon: 'cloud', fill: 'var(--ch-03-subtle)', stroke: 'var(--ch-03)', accent: 'var(--ch-03)', active: step === 2, onClick: () => setSelected('overlay') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 340" className="h-auto w-full select-none" role="img" aria-label="Bridge vs Host vs None vs Overlay network drivers">
        <SvgArrowDefs />

        {/* Bridge Mode (Left column) */}
        <Host x={20} y={20} width={295} height={295} title="Bridge Mode" subtitle="Isolated + NAT">
          <Container x={44} y={66} width={246} height={92} title="App Container" subtitle="eth0 172.20.0.2" writableLabel="private NET ns" active={step === 0} onClick={() => setSelected('bridge')} />
          <Arrow x1={167} y1={158} x2={167} y2={212} label="veth0" active={step === 0} animatePacket={playing && step === 0} color="var(--ch-05)" />
          <Layer x={44} y={216} width={246} height={74} label="br-app -> Host eth0" sublabel="iptables NAT + 127.0.0.11 DNS" fill="var(--ch-05-subtle)" stroke="var(--ch-05)" accent="var(--ch-05)" icon="network" onClick={() => setSelected('bridge')} />
        </Host>

        {/* Host Mode (Center column) */}
        <Host x={342} y={20} width={295} height={295} title="Host Mode" subtitle="No NAT (Linux)">
          <Layer x={366} y={76} width={246} height={94} label="Proxy Container" sublabel="Binds host :80 & :443" fill="var(--ch-01-subtle)" stroke="var(--ch-01)" accent="var(--ch-01)" icon="server" active={step === 1} onClick={() => setSelected('host')} />
          <Arrow x1={489} y1={170} x2={489} y2={214} label="direct" active={step === 1} animatePacket={playing && step === 1} />
          <Layer x={366} y={216} width={246} height={74} label="Shared Host NIC (eth0)" sublabel="No virtual bridge overhead" fill="var(--surface-elevated)" stroke="var(--ch-09)" accent="var(--ch-09)" icon="host" onClick={() => setSelected('host')} />
        </Host>

        {/* None & Overlay Multi-Host Zone (Right column) */}
        <Host x={664} y={20} width={296} height={295} title="None & Overlay" subtitle="Air-gap / Multi-host">
          <Layer x={688} y={66} width={248} height={84} label="None (--network none)" sublabel="Loopback 127.0.0.1 only" fill="var(--ch-08-subtle)" stroke="var(--ch-08)" accent="var(--ch-08)" icon="shield" locked active={step === 2} onClick={() => setSelected('none')} />
          <Layer x={688} y={176} width={248} height={114} label="Overlay (Multi-Host Mesh)" sublabel="Host A <- VXLAN Tunnel -> Host B" fill="var(--ch-03-subtle)" stroke="var(--ch-03)" accent="var(--ch-03)" icon="cloud" active={step === 2} onClick={() => setSelected('overlay')} />
        </Host>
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
