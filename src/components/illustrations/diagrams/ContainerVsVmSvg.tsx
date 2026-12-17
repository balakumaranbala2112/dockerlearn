import { useState } from 'react';
import { Bracket, Container, Host, Label, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  hypervisor: {
    title: 'Type-1 / Type-2 Hypervisor',
    subtitle: 'KVM · ESXi · Hyper-V',
    description: 'Emulates virtual CPU, RAM, disk, and NIC hardware for each Virtual Machine.',
  },
  guestos: {
    title: 'Separate Guest OS Per VM',
    subtitle: '512 MB - 2 GB+ RAM & 15-60s Boot',
    description: 'Every VM boots its own kernel and init system, like building three houses with separate plumbing.',
  },
  hostkernel: {
    title: 'Shared Host Linux Kernel',
    subtitle: '1 Kernel · Near-Zero Overhead',
    description: 'All containers issue system calls directly to one running host kernel without booting a guest OS.',
    cliCommand: 'uname -a',
  },
  crates: {
    title: 'Isolated Containers (PID 1)',
    subtitle: '50-500 ms Boot Time',
    description: 'Namespaces give each container private PIDs, network interfaces, and folders on top of shared image layers.',
    cliCommand: 'docker run -d nginx:alpine',
  },
};

const STEPS = [
  { title: '1. Virtual Machines duplicate the OS', description: 'Each VM bundles its own full kernel, libraries, and virtual hardware, consuming gigabytes before the app starts.' },
  { title: '2. Containers share one host kernel', description: 'Docker uses Linux namespaces and cgroups so three isolated apps share one running kernel cleanly.' },
  { title: '3. Why density and boot time differ 20x', description: 'Skipping guest OS boot lets containers launch in milliseconds while stacking cleanly onto shared image layers.' },
];

export function ContainerVsVmSvg() {
  const isCompact = useIsCompactDiagram();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div>
      {isCompact ? (
        <CompactVerticalDiagram
          ariaLabel="Virtual Machines vs Docker Containers comparison"
          nodes={[
            { id: 'vm-guest', label: 'VMs: Guest OS per App', sublabel: '3 separate kernels (~6 GB)', icon: 'host', arrowLabel: 'vs', fill: 'var(--danger-subtle)', stroke: 'var(--danger)', accent: 'var(--danger)', active: step === 0, onClick: () => setSelected('guestos') },
            { id: 'vm-hyp', label: 'Hypervisor Layer', sublabel: 'Hardware virtualization', icon: 'cpu', fill: 'var(--ch-02-subtle)', stroke: 'var(--ch-02)', accent: 'var(--ch-02)', onClick: () => setSelected('hypervisor') },
            { id: 'ct-apps', label: 'Containers: Apps A/B/C', sublabel: 'Isolated PIDs (~90 MB total)', icon: 'container', dashed: true, fill: 'var(--brand-subtle)', stroke: 'var(--brand)', accent: 'var(--brand)', active: step >= 1, onClick: () => setSelected('crates') },
            { id: 'ct-kernel', label: 'Shared Host Kernel', sublabel: 'No Guest OS boot', icon: 'cpu', locked: true, fill: 'var(--success-subtle)', stroke: 'var(--success)', accent: 'var(--success)', active: step >= 1, onClick: () => setSelected('hostkernel') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 390" className="h-auto w-full select-none" role="img" aria-label="Container vs Virtual Machine horizontal comparison">
        <SvgArrowDefs />
        {/* Left: Virtual Machine Architecture */}
        <text x="120" y="30" fill="var(--foreground)" fontSize="18" fontWeight="700" fontFamily="var(--font-diagram)">
          Virtual Machines (Separate Houses)
        </text>

        <Host x={115} y={48} width={330} height={310} title="Physical Server" subtitle="~6 GB RAM base">
          {/* 3 VM Columns inside Host */}
          {[0, 1, 2].map((i) => {
            const cx = 132 + i * 102;
            return (
              <g key={i}>
                <Layer
                  x={cx}
                  y={96}
                  width={92}
                  height={48}
                  label={`App ${String.fromCharCode(65 + i)}`}
                  fill="var(--surface-elevated)"
                  stroke="var(--border)"
                  onClick={() => setSelected('guestos')}
                />
                <Layer
                  x={cx}
                  y={152}
                  width={92}
                  height={62}
                  label="Guest OS"
                  sublabel="2 GB"
                  fill="var(--danger-subtle)"
                  stroke="var(--danger)"
                  accent="var(--danger)"
                  onClick={() => setSelected('guestos')}
                />
              </g>
            );
          })}
          <Layer
            x={132}
            y={226}
            width={296}
            height={52}
            label="Hypervisor (KVM / ESXi)"
            sublabel="Virtualizes CPU, RAM & Disk"
            fill="var(--ch-02-subtle)"
            stroke="var(--ch-02)"
            accent="var(--ch-02)"
            onClick={() => setSelected('hypervisor')}
          />
          <Layer
            x={132}
            y={290}
            width={296}
            height={48}
            label="Physical Hardware"
            fill="var(--surface-elevated)"
            stroke="var(--border)"
          />
        </Host>

        <Bracket x={100} y={96} length={118} orientation="left" color="var(--danger)" label="30-60s" sublabel="Full OS boot" />

        {/* Right: Container Architecture */}
        <text x="530" y="30" fill="var(--foreground)" fontSize="18" fontWeight="700" fontFamily="var(--font-diagram)">
          Docker Containers (Apartments on One Foundation)
        </text>

        <Host x={525} y={48} width={340} height={310} title="Linux Host" subtitle="~90 MB total">
          {[0, 1, 2].map((i) => {
            const cx = 542 + i * 104;
            return (
              <Container
                key={i}
                x={cx}
                y={96}
                width={96}
                height={118}
                title={`App ${String.fromCharCode(65 + i)}`}
                subtitle="Libs only"
                writableLabel="rw lid"
                active={step >= 1}
                onClick={() => setSelected('crates')}
              />
            );
          })}

          <Layer
            x={542}
            y={226}
            width={306}
            height={52}
            label="dockerd · containerd · runc"
            sublabel="Namespaces & cgroups isolation"
            fill="var(--ch-04-subtle)"
            stroke="var(--ch-04)"
            accent="var(--ch-04)"
            onClick={() => setSelected('crates')}
          />
          <Layer
            x={542}
            y={290}
            width={306}
            height={48}
            label="Shared Host Linux Kernel"
            fill="var(--success-subtle)"
            stroke="var(--success)"
            accent="var(--success)"
            locked
            active={step >= 1}
            onClick={() => setSelected('hostkernel')}
          />
        </Host>

        <Label
          fromX={865}
          fromY={154}
          toX={892}
          toY={154}
          title="< 500 ms"
          subtitle="Instant fork"
          color="var(--success)"
        />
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
