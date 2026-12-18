import { useEffect, useState, type FocusEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  Arrow,
  Bracket,
  Container,
  GroupRegion,
  Label,
  Layer,
  Registry,
  SvgArrowDefs,
} from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const NODES: Record<string, HotspotDetails> = {
  cli: {
    title: 'Docker CLI',
    subtitle: 'docker run -d -p 8080:80 nginx',
    description: 'Parses terminal flags and translates your command into a REST API call.',
    details: ['Never launches containers itself.', 'Speaks over /var/run/docker.sock or remote SSH/TLS.'],
    cliCommand: 'docker context ls',
  },
  daemon: {
    title: 'Docker Daemon (dockerd)',
    subtitle: 'Control Plane API',
    description: 'Manages images, bridge networks, volumes, and delegates container execution to containerd.',
    cliCommand: 'docker info',
  },
  registry: {
    title: 'Docker Registry (Hub / GHCR / ECR)',
    subtitle: 'Manifests & Compressed Layers',
    description: 'Stores versioned OCI manifests and immutable layer tarballs pulled when missing locally.',
    cliCommand: 'docker pull nginx:alpine',
  },
  containerd: {
    title: 'containerd + shim',
    subtitle: 'High-Level Supervisor',
    description: 'Unpacks image layers via OverlayFS and supervises live stdio streams via per-container shims.',
    details: ['Decouples running containers from dockerd restarts when live-restore is enabled.'],
  },
  runc: {
    title: 'runc (OCI Runtime)',
    subtitle: 'Namespaces & cgroups',
    description: 'Configures Linux isolation walls (PID, NET, MNT) and resource limits, launches PID 1, then exits.',
  },
  container: {
    title: 'Running Container',
    subtitle: 'PID 1 on Host Kernel',
    description: 'Your app process executing inside its private filesystem view and thin writable lid.',
    cliCommand: 'docker ps',
  },
};

const STEPS = [
  { id: 'cli', title: '1. CLI sends REST call', description: 'docker run translates terminal flags into an HTTP POST over /var/run/docker.sock.' },
  { id: 'registry', title: '2. Daemon checks Registry', description: 'If nginx:alpine is missing locally, dockerd pulls its immutable layer blobs over HTTPS.' },
  { id: 'containerd', title: '3. containerd prepares snapshots', description: 'containerd unpacks read-only layers and spawns a lightweight per-container shim.' },
  { id: 'runc', title: '4. runc builds kernel walls', description: 'runc invokes clone() and cgroups syscalls, launches PID 1 inside the container, then exits.' },
  { id: 'container', title: '5. Container runs on host kernel', description: 'The live process runs inside its isolated rootfs with a thin writable layer on top.' },
];

export interface DockerArchitectureSvgProps {
  autoPlay?: boolean;
  loop?: boolean;
  stepIntervalMs?: number;
}

export function DockerArchitectureSvg({
  autoPlay = false,
  loop = false,
  stepIntervalMs = 2400,
}: DockerArchitectureSvgProps = {}) {
  const isCompact = useIsCompactDiagram();
  const prefersReducedMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(() => Boolean(autoPlay && !prefersReducedMotion));
  const [isPausedByInteraction, setIsPausedByInteraction] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (prefersReducedMotion) {
      setPlaying(false);
    }
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!playing || isPausedByInteraction || prefersReducedMotion) return;
    const t = window.setInterval(() => {
      setStep((s) => {
        if (s + 1 >= STEPS.length) {
          if (loop) return 0;
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, stepIntervalMs);
    return () => window.clearInterval(t);
  }, [playing, isPausedByInteraction, prefersReducedMotion, loop, stepIntervalMs]);

  const handleBlurCapture = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsPausedByInteraction(false);
    }
  };

  return (
    <div>
      <div
        onMouseEnter={() => setIsPausedByInteraction(true)}
        onMouseLeave={() => setIsPausedByInteraction(false)}
        onFocusCapture={() => setIsPausedByInteraction(true)}
        onBlurCapture={handleBlurCapture}
      >
        {isCompact ? (
          <CompactVerticalDiagram
            ariaLabel="Docker Engine architecture"
            nodes={[
              { id: 'cli', label: 'Docker CLI', sublabel: 'docker run', icon: 'terminal', arrowLabel: 'REST (/var/run/docker.sock)', fill: 'var(--ch-01-subtle)', stroke: 'var(--ch-01)', accent: 'var(--ch-01)', active: step === 0, onClick: () => setSelected('cli') },
              { id: 'daemon', label: 'dockerd Daemon', sublabel: 'Pulls Registry Blobs via HTTPS', icon: 'server', arrowLabel: 'gRPC', fill: 'var(--ch-02-subtle)', stroke: 'var(--ch-02)', accent: 'var(--ch-02)', active: step === 1, onClick: () => setSelected('daemon') },
              { id: 'containerd', label: 'containerd + shim', sublabel: 'OverlayFS Snapshots & Stdio', icon: 'layers', arrowLabel: 'OCI bundle', fill: 'var(--ch-04-subtle)', stroke: 'var(--ch-04)', accent: 'var(--ch-04)', active: step === 2, onClick: () => setSelected('containerd') },
              { id: 'runc', label: 'runc (OCI Runtime)', sublabel: 'Namespaces + cgroups -> exits', icon: 'cpu', arrowLabel: 'exec PID 1', fill: 'var(--surface-elevated)', stroke: 'var(--ch-08)', accent: 'var(--ch-08)', active: step === 3, onClick: () => setSelected('runc') },
              { id: 'container', label: 'Container (PID 1)', sublabel: 'Thin writable lid on host kernel', icon: 'container', dashed: true, fill: 'var(--brand-subtle)', stroke: 'var(--brand)', accent: 'var(--brand)', active: step >= 4, onClick: () => setSelected('container') },
            ]}
          />
        ) : (
        <svg viewBox="0 0 980 356" className="h-auto w-full select-none" role="img" aria-label="Docker Engine horizontal architecture">
        <SvgArrowDefs />

        {/* Registry above Daemon */}
        <Registry
          x={260}
          y={16}
          width={230}
          height={68}
          title="Docker Registry"
          subtitle="Blobs & Manifests"
          active={step === 1}
          onClick={() => setSelected('registry')}
        />

        {/* Docker Host Dashed Boundary */}
        <GroupRegion
          x={244}
          y={104}
          width={730}
          height={152}
          title="Docker Host"
          stroke="var(--muted-foreground)"
          fill="var(--surface)"
          fillOpacity={0.28}
        />

        <Arrow x1={375} y1={88} x2={375} y2={142} label="HTTPS pull" active={step === 1} animatePacket={step === 1 || playing} color="var(--ch-03)" />

        {/* Horizontal Execution Pipeline */}
        <Layer
          x={20}
          y={146}
          width={184}
          height={80}
          label="Docker CLI"
          sublabel="docker run"
          fill="var(--ch-01-subtle)"
          stroke="var(--ch-01)"
          accent="var(--ch-01)"
          icon="terminal"
          active={step === 0}
          onClick={() => setSelected('cli')}
        />
        <Arrow x1={204} y1={186} x2={256} y2={186} label="REST" active={step <= 1} animatePacket={step === 0 || playing} />

        <Layer
          x={260}
          y={146}
          width={230}
          height={80}
          label="dockerd Daemon"
          sublabel="API · Networks"
          fill="var(--ch-02-subtle)"
          stroke="var(--ch-02)"
          accent="var(--ch-02)"
          icon="server"
          active={step === 1}
          onClick={() => setSelected('daemon')}
        />
        <Arrow x1={490} y1={186} x2={540} y2={186} label="gRPC" active={step >= 2} animatePacket={step === 2 || playing} />

        <Layer
          x={544}
          y={146}
          width={196}
          height={80}
          label="containerd"
          sublabel="Snapshots + Shim"
          fill="var(--ch-04-subtle)"
          stroke="var(--ch-04)"
          accent="var(--ch-04)"
          icon="layers"
          active={step === 2}
          onClick={() => setSelected('containerd')}
        />
        <Arrow x1={740} y1={186} x2={790} y2={186} label="OCI" active={step >= 3} animatePacket={step === 3 || playing} />

        <Container
          x={794}
          y={132}
          width={172}
          height={104}
          title="Container"
          subtitle="PID 1 (runc)"
          writableLabel="thin writable lid"
          active={step >= 3}
          onClick={() => setSelected('container')}
        />

        {/* External brackets & annotations underneath */}
        <Bracket x={260} y={264} length={480} orientation="bottom" color="var(--muted-foreground)" label="Daemon & OCI Control Plane" sublabel="containerd-shim stays alive if dockerd restarts" />
        <g
          role="button"
          tabIndex={0}
          onClick={() => setSelected('runc')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSelected('runc');
            }
          }}
          style={{ cursor: 'pointer' }}
        >
          <Label
            fromX={880}
            fromY={238}
            toX={880}
            toY={276}
            title="runc exits after fork"
            subtitle="Inspect runc (OCI runtime)"
            align="center"
            color="var(--brand)"
          />
        </g>
        </svg>
        )}
      </div>

      <FloatingNodeCallout node={selected ? NODES[selected] : null} onClose={() => setSelected(null)} />
      <StepControls
        steps={STEPS}
        currentStep={step}
        onSelectStep={setStep}
        isPlaying={playing}
        onTogglePlay={() => {
          setIsPausedByInteraction(false);
          setPlaying((p) => !p);
        }}
        onReset={() => {
          setPlaying(false);
          setStep(0);
          setSelected(null);
        }}
      />
    </div>
  );
}
