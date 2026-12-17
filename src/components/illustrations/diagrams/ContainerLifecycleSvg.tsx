import { useEffect, useState } from 'react';
import { Arrow, Container, Label, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  created: {
    title: 'Created State',
    subtitle: 'docker create',
    description: 'Container metadata, writable lid, and network endpoints exist on disk, but PID 1 has not started.',
    cliCommand: 'docker create --name web nginx',
  },
  running: {
    title: 'Running State',
    subtitle: 'docker start / docker run',
    description: 'Foreground PID 1 process executes inside namespaces and cgroups until it finishes or receives SIGTERM.',
    cliCommand: 'docker run -d --name web nginx',
  },
  paused: {
    title: 'Paused State',
    subtitle: 'docker pause (cgroups freezer)',
    description: 'Linux cgroups freezer suspends every process thread in RAM without killing connections.',
    cliCommand: 'docker pause web && docker unpause web',
  },
  exited: {
    title: 'Exited State',
    subtitle: 'Exit 0 (clean) · Exit 137 (SIGKILL)',
    description: 'PID 1 ended. Writable layer stays intact on disk for logs inspection until deleted.',
    cliCommand: 'docker stop web',
  },
  removed: {
    title: 'Removed',
    subtitle: 'docker rm',
    description: 'Deletes the container ID and its ephemeral writable layer while preserving named volumes and images.',
    cliCommand: 'docker rm web',
  },
};

const STEPS = [
  { title: '1. Create container metadata', description: 'docker create allocates container ID, mounts OverlayFS writable lid, and prepares veth pairs.' },
  { title: '2. Run PID 1 foreground process', description: 'docker start launches PID 1. As long as PID 1 stays alive, the container status stays Up.' },
  { title: '3. Stop gracefully (SIGTERM -> 10s SIGKILL)', description: 'docker stop sends SIGTERM first, giving the app 10 seconds to flush requests before SIGKILL (exit 137).' },
  { title: '4. Remove writable layer', description: 'docker rm deletes the stopped container and its writable layer; restarting instead boots right back up.' },
];

export function ContainerLifecycleSvg() {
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
          ariaLabel="Container lifecycle states"
          nodes={[
            { id: 'created', label: 'Created', sublabel: 'docker create', icon: 'package', arrowLabel: 'start', fill: 'var(--ch-01-subtle)', stroke: 'var(--ch-01)', accent: 'var(--ch-01)', active: step === 0, onClick: () => setSelected('created') },
            { id: 'running', label: 'Running (PID 1)', sublabel: 'Foreground app executing', icon: 'container', dashed: true, arrowLabel: 'SIGTERM', fill: 'var(--brand-subtle)', stroke: 'var(--brand)', accent: 'var(--brand)', active: step === 1, onClick: () => setSelected('running') },
            { id: 'exited', label: 'Exited (0 / 137)', sublabel: 'Writable lid retained', icon: 'clock', arrowLabel: 'docker rm', fill: 'var(--surface)', stroke: 'var(--muted-foreground)', accent: 'var(--muted-foreground)', active: step === 2, onClick: () => setSelected('exited') },
            { id: 'removed', label: 'Removed', sublabel: 'Upperdir wiped', icon: 'branch', dashed: true, fill: 'var(--danger-subtle)', stroke: 'var(--danger)', accent: 'var(--danger)', active: step === 3, onClick: () => setSelected('removed') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 310" className="h-auto w-full select-none" role="img" aria-label="Container lifecycle state transitions">
        <SvgArrowDefs />

        <Layer
          x={20}
          y={104}
          width={154}
          height={82}
          label="Created"
          sublabel="docker create"
          fill="var(--ch-01-subtle)"
          stroke="var(--ch-01)"
          accent="var(--ch-01)"
          icon="package"
          active={step === 0}
          onClick={() => setSelected('created')}
        />
        <Arrow x1={174} y1={145} x2={222} y2={145} label="start" active={step <= 1} animatePacket={step === 1 || playing} />

        <Container
          x={226}
          y={94}
          width={194}
          height={102}
          title="Running"
          subtitle="PID 1 active"
          writableLabel="rw active"
          active={step === 1}
          onClick={() => setSelected('running')}
        />

        {/* Paused branch above Running */}
        <Layer
          x={244}
          y={12}
          width={158}
          height={54}
          label="Paused"
          sublabel="cgroups freeze"
          fill="var(--warning-subtle)"
          stroke="var(--warning)"
          accent="var(--warning)"
          onClick={() => setSelected('paused')}
        />
        <Arrow x1={323} y1={94} x2={323} y2={70} dashed color="var(--warning)" />

        <Arrow x1={420} y1={145} x2={492} y2={145} label="SIGTERM" active={step === 2} animatePacket={step === 2 || playing} color="var(--warning)" />

        <Layer
          x={496}
          y={104}
          width={194}
          height={82}
          label="Exited (0 / 137)"
          sublabel="Writable lid kept"
          fill="var(--surface)"
          stroke="var(--muted-foreground)"
          accent="var(--muted-foreground)"
          icon="clock"
          active={step === 2}
          onClick={() => setSelected('exited')}
        />

        {/* Restart loop arrow */}
        <Arrow
          x1={593}
          y1={188}
          x2={323}
          y2={198}
          curveOffset={-58}
          label="docker restart / start"
          active={step === 2}
          dashed
          color="var(--ch-05)"
        />

        <Arrow x1={690} y1={145} x2={756} y2={145} label="docker rm" active={step === 3} animatePacket={step === 3 || playing} color="var(--danger)" />

        <Layer
          x={760}
          y={104}
          width={194}
          height={82}
          label="Removed"
          sublabel="Upperdir wiped"
          fill="var(--danger-subtle)"
          stroke="var(--danger)"
          accent="var(--danger)"
          dashed
          active={step === 3}
          onClick={() => setSelected('removed')}
        />

        <Label fromX={593} fromY={104} toX={593} toY={52} title="Logs stay readable" subtitle="docker logs works even after exit" align="center" color="var(--muted-foreground)" />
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
