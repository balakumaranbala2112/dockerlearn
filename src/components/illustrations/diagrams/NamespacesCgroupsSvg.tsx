import { useEffect, useState } from 'react';
import { Bracket, Container, Host, Label, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  namespaces: {
    title: 'Linux Namespaces (Visibility Walls)',
    subtitle: 'PID · NET · MNT · UTS · IPC · USER',
    description: 'Filters what a container process can see: its own PID 1, private virtual network card, and isolated root directory.',
    cliCommand: 'docker exec api ps aux',
  },
  cgroups: {
    title: 'cgroups v2 (Resource Caps)',
    subtitle: '--memory=512m --cpus=1.5 --pids-limit=200',
    description: 'Prevents one runaway container from exhausting all host RAM or CPU cores.',
    cliCommand: 'docker stats --no-stream',
  },
  seccomp: {
    title: 'Capabilities & seccomp-bpf',
    subtitle: '~14 safe defaults · 44+ dangerous syscalls blocked',
    description: 'Strips dangerous root kernel abilities like loading kernel modules or rebooting the host.',
  },
};

const STEPS = [
  { title: '1. Namespaces isolate visibility', description: 'PID, NET, and MNT namespaces give each container its own process tree, IP, and mounted files.' },
  { title: '2. cgroups cap CPU, RAM, and PIDs', description: 'Even as PID 1 inside its box, cgroups stop a memory leak from crashing sibling containers.' },
  { title: '3. Capabilities & seccomp lock syscalls', description: 'Docker strips privileged kernel capabilities by default on top of the shared Linux kernel.' },
];

export function NamespacesCgroupsSvg() {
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
          ariaLabel="Namespaces and cgroups isolation"
          nodes={[
            { id: 'ns', label: 'Linux Namespaces', sublabel: 'PID · NET · MNT · UTS walls', icon: 'container', dashed: true, fill: 'var(--ch-04-subtle)', stroke: 'var(--ch-04)', accent: 'var(--ch-04)', active: step === 0, onClick: () => setSelected('namespaces') },
            { id: 'cg', label: 'cgroups v2 Caps', sublabel: 'Max RAM, CPU & PIDs budget', icon: 'cpu', fill: 'var(--ch-06-subtle)', stroke: 'var(--ch-06)', accent: 'var(--ch-06)', active: step === 1, onClick: () => setSelected('cgroups') },
            { id: 'sec', label: 'Host Kernel + seccomp', sublabel: 'Stripped caps & syscall filter', icon: 'shield', locked: true, fill: 'var(--ch-08-subtle)', stroke: 'var(--ch-08)', accent: 'var(--ch-08)', active: step === 2, onClick: () => setSelected('seccomp') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 340" className="h-auto w-full select-none" role="img" aria-label="Linux namespaces and cgroups container isolation">
        <SvgArrowDefs />
        <Host x={190} y={24} width={580} height={290} title="Linux Host Machine" subtitle="Shared Host Kernel">
          <Container
            x={218}
            y={72}
            width={245}
            height={118}
            title="Container A (API)"
            subtitle="PID 1 · eth0 · Max 512M / 1.5 CPU"
            writableLabel="Namespaces + cgroups"
            active={step <= 1}
            onClick={() => setSelected('namespaces')}
          />

          <Container
            x={498}
            y={72}
            width={245}
            height={118}
            title="Container B (Worker)"
            subtitle="PID 1 · eth0 · Max 256M / 0.5 CPU"
            writableLabel="Namespaces + cgroups"
            active={step <= 1}
            onClick={() => setSelected('cgroups')}
          />

          <Layer
            x={218}
            y={208}
            width={525}
            height={82}
            label="Shared Linux Kernel · seccomp-bpf + Capabilities Drop"
            sublabel="Blocks reboot, module loading, and raw disk access by default"
            fill="var(--ch-08-subtle)"
            stroke="var(--ch-08)"
            accent="var(--ch-08)"
            icon="shield"
            locked
            active={step === 2}
            onClick={() => setSelected('seccomp')}
          />
        </Host>

        {/* External brackets left & right */}
        <Bracket x={172} y={72} length={118} orientation="left" color="var(--ch-04)" label="Namespaces" sublabel="What you can see" />
        <Label fromX={772} fromY={131} toX={806} toY={131} title="cgroups v2" subtitle="How much you can use" color="var(--ch-06)" />
        <Label fromX={772} fromY={249} toX={806} toY={249} title="Zero hypervisor" subtitle="Syscalls run natively" color="var(--ch-08)" />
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
