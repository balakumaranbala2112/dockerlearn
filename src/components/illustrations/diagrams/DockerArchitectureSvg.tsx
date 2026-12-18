import { useEffect, useState, type FocusEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import { DiagramDefs, RegionBox, TechConnector, TechNode } from '../diagramKit';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';

const NODES: Record<string, HotspotDetails> = {
  developer: {
    title: 'Developer Workstation',
    subtitle: 'Terminal / IDE / Compose',
    description:
      'You type CLI commands such as docker build or docker run. Your workstation can talk to a local Linux socket or a remote cloud daemon over SSH.',
    cliCommand: 'docker version',
  },
  cli: {
    title: 'Docker CLI (docker)',
    subtitle: 'Client Command Parser',
    description:
      'Lightweight command-line client that parses flags, reads build contexts, and translates your command into a REST API request.',
    details: [
      'Does not build images or launch containers directly.',
      'Routes calls using the active docker context profile.',
    ],
    cliCommand: 'docker context ls',
  },
  api: {
    title: 'Docker Engine API',
    subtitle: 'REST over /var/run/docker.sock',
    description:
      'Versioned HTTP/JSON control endpoint exposed on a local Unix socket (or TLS/SSH tunnel) connecting the client to dockerd.',
    cliCommand: 'docker info',
  },
  dockerd: {
    title: 'dockerd (Docker Daemon)',
    subtitle: 'Persistent Host Control Plane',
    description:
      'Coordinates image storage, bridge networks, DNS, and volumes while delegating builds to BuildKit and runtime execution to containerd.',
    cliCommand: 'docker system df',
  },
  buildkit: {
    title: 'BuildKit Build System',
    subtitle: 'Dockerfile Graph & Cache Engine',
    description:
      'Parses Dockerfiles as concurrent build graphs, mounts ephemeral secrets or package caches, and outputs deduplicated OCI image layers.',
    cliCommand: 'docker buildx build -t app:1.0 .',
  },
  containerd: {
    title: 'containerd',
    subtitle: 'CNCF Container Supervisor',
    description:
      'Pulls image manifests and compressed layer blobs from registries, prepares OverlayFS snapshots, and manages container lifecycle state.',
    cliCommand: 'docker pull nginx:alpine',
  },
  shim: {
    title: 'containerd-shim',
    subtitle: 'Per-Container Process Parent',
    description:
      'Keeps container stdio pipes open and reports exit codes even if dockerd restarts for upgrades (daemonless container survival).',
  },
  runc: {
    title: 'runc (OCI Runtime)',
    subtitle: 'Namespace & Cgroup Creator',
    description:
      'Reads the OCI runtime spec, configures Linux namespaces and cgroups, forks the container PID 1 process, and exits immediately.',
  },
  containers: {
    title: 'Isolated Containers',
    subtitle: 'Container 1 (nginx) · Container 2 (api)',
    description:
      'Each container runs as regular Linux processes with its own private PID, NET, and MNT views plus a thin writable top layer.',
    cliCommand: 'docker ps',
  },
  kernel: {
    title: 'Host Linux Kernel',
    subtitle: 'namespaces · cgroups v2 · OverlayFS · netfilter',
    description:
      'Every container shares the single running Linux kernel. On macOS or Windows, Docker Desktop / WSL2 provides a lightweight Linux VM hosting this kernel.',
    cliCommand: 'docker info --format "{{.KernelVersion}}"',
  },
};

const STEPS = [
  {
    id: 'client',
    title: '1. Developer & CLI send request',
    description:
      'You run docker build or docker run; the Docker CLI encodes options into a request to the Docker Engine API.',
  },
  {
    id: 'daemon',
    title: '2. dockerd routes build vs runtime work',
    description:
      'dockerd verifies networks and volumes, sending Dockerfile builds to BuildKit and container execution to containerd.',
  },
  {
    id: 'buildkit',
    title: '3. BuildKit produces OCI image layers',
    description:
      'BuildKit resolves dependencies concurrently, caches unchanged instructions, and saves read-only layers into image storage.',
  },
  {
    id: 'runtime',
    title: '4. containerd + shim + runc create isolation',
    description:
      'containerd starts a per-container shim; runc applies namespaces and cgroups, starts PID 1 inside the container, then exits.',
  },
  {
    id: 'kernel',
    title: '5. Containers execute on the shared Linux kernel',
    description:
      'Running apps make syscalls directly to the host Linux kernel inside their isolated filesystem, CPU/RAM cgroups, and virtual network interfaces.',
  },
];

export interface DockerArchitectureSvgProps {
  autoPlay?: boolean;
  loop?: boolean;
  stepIntervalMs?: number;
}

export function DockerArchitectureSvg({
  autoPlay = false,
  loop = false,
  stepIntervalMs = 2800,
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
    <div className="w-full">
      <div
        onMouseEnter={() => setIsPausedByInteraction(true)}
        onMouseLeave={() => setIsPausedByInteraction(false)}
        onFocusCapture={() => setIsPausedByInteraction(true)}
        onBlurCapture={handleBlurCapture}
      >
        {isCompact ? (
          <svg
            viewBox="0 0 380 560"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Docker architecture vertical diagram from developer client to Linux kernel"
          >
            <DiagramDefs idPrefix="hero-m" />
            <RegionBox x={8} y={8} width={364} height={92} title="Client" stroke="var(--ch-01)" />
            <TechNode x={20} y={36} width={150} height={52} title="Developer" subtitle="Shell / IDE" glyph="user" accent="var(--ch-01)" active={step === 0} onClick={() => setSelected('developer')} />
            <TechNode x={206} y={36} width={154} height={52} title="Docker CLI" subtitle="docker run / build" glyph="cli" accent="var(--ch-01)" active={step === 0} onClick={() => setSelected('cli')} />
            <TechConnector d="M 170 62 L 204 62" active={step === 0} idPrefix="hero-m" />

            <TechConnector d="M 283 88 L 283 122" label="Engine API" labelX={230} labelY={108} active={step === 0} stepNumber={1} stepX={283} stepY={105} idPrefix="hero-m" />

            <RegionBox x={8} y={124} width={364} height={352} title="Docker Host" subtitle="Linux / VM" stroke="var(--ch-02)" />
            <TechNode x={20} y={152} width={340} height={52} title="dockerd Daemon" subtitle="Control plane, API, network & volume state" glyph="daemon" accent="var(--ch-02)" active={step === 1} onClick={() => setSelected('dockerd')} />

            <RegionBox x={20} y={218} width={160} height={90} title="Build System" borderStyle="dotted" stroke="var(--ch-03)" />
            <TechNode x={30} y={246} width={140} height={50} title="BuildKit" subtitle="Layers & cache" glyph="build" accent="var(--ch-03)" active={step === 2} onClick={() => setSelected('buildkit')} />
            <TechConnector d="M 100 204 L 100 244" variant="dashed" active={step === 2} stepNumber={2} stepX={100} stepY={224} idPrefix="hero-m" />

            <RegionBox x={192} y={218} width={168} height={244} title="Container Runtime" borderStyle="dotted" stroke="var(--ch-04)" />
            <TechNode x={204} y={246} width={144} height={46} title="containerd" subtitle="Snapshots & pull" glyph="runtime" accent="var(--ch-04)" active={step === 3} onClick={() => setSelected('containerd')} />
            <TechNode x={204} y={306} width={144} height={44} title="containerd-shim" subtitle="Stdio supervisor" glyph="shim" accent="var(--ch-04)" active={step === 3} onClick={() => setSelected('shim')} />
            <TechNode x={204} y={362} width={144} height={44} title="runc (OCI)" subtitle="Namespaces, exits" glyph="runc" accent="var(--ch-08)" active={step === 3} onClick={() => setSelected('runc')} />
            <TechNode x={204} y={416} width={144} height={38} title="Containers" subtitle="PID 1 apps" glyph="container" dashed accent="var(--brand)" active={step === 4} onClick={() => setSelected('containers')} />
            <TechConnector d="M 276 204 L 276 244" active={step === 3} idPrefix="hero-m" />
            <TechConnector d="M 276 292 L 276 304" active={step === 3} idPrefix="hero-m" />
            <TechConnector d="M 276 350 L 276 360" active={step === 3} idPrefix="hero-m" />
            <TechConnector d="M 276 406 L 276 414" variant="dashed" active={step === 4} idPrefix="hero-m" />

            <RegionBox x={8} y={488} width={364} height={64} title="Operating System" borderStyle="solid" stroke="var(--border)" />
            <TechNode x={20} y={512} width={340} height={34} title="Linux Kernel" subtitle="namespaces · cgroups · OverlayFS" glyph="kernel" accent="var(--foreground)" active={step === 4} onClick={() => setSelected('kernel')} />
          </svg>
        ) : (
          <svg
            viewBox="0 0 920 410"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Docker architecture showing Developer, Docker CLI, Engine API, dockerd, BuildKit, containerd, containerd-shim, runc, Containers, and Linux Kernel"
          >
            <DiagramDefs idPrefix="hero-d" />

            {/* 1. CLIENT BOUNDARY */}
            <RegionBox
              x={12}
              y={16}
              width={216}
              height={292}
              title="Client"
              subtitle="Workstation"
              stroke="var(--ch-01)"
              titleColor="var(--ch-01)"
            />
            <TechNode
              x={28}
              y={56}
              width={184}
              height={64}
              title="Developer"
              subtitle="Terminal / IDE"
              glyph="user"
              accent="var(--ch-01)"
              active={step === 0}
              onClick={() => setSelected('developer')}
            />
            <TechConnector
              d="M 120 120 L 120 156"
              active={step === 0}
              idPrefix="hero-d"
            />
            <TechNode
              x={28}
              y={158}
              width={184}
              height={66}
              title="Docker CLI"
              subtitle="docker build / run"
              glyph="cli"
              accent="var(--ch-01)"
              active={step === 0}
              onClick={() => setSelected('cli')}
            />
            <TechNode
              x={28}
              y={240}
              width={184}
              height={54}
              title="Docker Engine API"
              subtitle="REST /docker.sock"
              glyph="api"
              accent="var(--ch-02)"
              active={step === 0}
              onClick={() => setSelected('api')}
            />
            <TechConnector
              d="M 120 224 L 120 238"
              active={step === 0}
              idPrefix="hero-d"
            />

            {/* Client -> Host Connector */}
            <TechConnector
              d="M 212 267 C 242 267, 232 104, 266 104"
              variant="solid"
              active={step === 0 || step === 1}
              stepNumber={1}
              stepX={238}
              stepY={186}
              idPrefix="hero-d"
            />

            {/* 2. DOCKER HOST BOUNDARY */}
            <RegionBox
              x={252}
              y={16}
              width={656}
              height={292}
              title="Docker Host"
              subtitle="Local Linux / WSL2 / VM"
              stroke="var(--ch-02)"
              titleColor="var(--ch-02)"
            />

            <TechNode
              x={270}
              y={64}
              width={170}
              height={76}
              title="dockerd"
              subtitle="Daemon Control Plane"
              glyph="daemon"
              accent="var(--ch-02)"
              active={step === 1}
              onClick={() => setSelected('dockerd')}
            />

            {/* Build System Boundary */}
            <RegionBox
              x={270}
              y={168}
              width={170}
              height={126}
              title="Build System"
              borderStyle="dotted"
              stroke="var(--ch-03)"
              titleColor="var(--ch-03)"
            />
            <TechNode
              x={282}
              y={202}
              width={146}
              height={76}
              title="BuildKit"
              subtitle="Parallel OCI Layers"
              glyph="build"
              accent="var(--ch-03)"
              active={step === 2}
              onClick={() => setSelected('buildkit')}
            />

            <TechConnector
              d="M 355 140 L 355 198"
              variant="dashed"
              active={step === 2}
              stepNumber={2}
              stepX={355}
              stepY={166}
              idPrefix="hero-d"
            />

            {/* Container Runtime Boundary */}
            <RegionBox
              x={462}
              y={46}
              width={432}
              height={248}
              title="Container Runtime"
              borderStyle="dotted"
              stroke="var(--ch-04)"
              titleColor="var(--ch-04)"
            />

            <TechConnector
              d="M 440 102 L 478 102"
              active={step === 1 || step === 3}
              label="gRPC"
              labelX={459}
              labelY={84}
              idPrefix="hero-d"
            />

            <TechNode
              x={480}
              y={74}
              width={176}
              height={64}
              title="containerd"
              subtitle="Images & Snapshots"
              glyph="runtime"
              accent="var(--ch-04)"
              active={step === 3}
              onClick={() => setSelected('containerd')}
            />

            <TechConnector
              d="M 568 138 L 568 194"
              active={step === 3}
              stepNumber={3}
              stepX={568}
              stepY={166}
              idPrefix="hero-d"
            />

            <TechNode
              x={480}
              y={196}
              width={176}
              height={76}
              title="containerd-shim"
              subtitle="Logs & Exit Monitor"
              glyph="shim"
              accent="var(--ch-04)"
              active={step === 3}
              onClick={() => setSelected('shim')}
            />

            <TechConnector
              d="M 656 234 L 700 234"
              active={step === 3}
              idPrefix="hero-d"
            />

            <TechNode
              x={702}
              y={196}
              width={176}
              height={76}
              title="runc"
              subtitle="Setup & Fork (Exits)"
              glyph="runc"
              accent="var(--ch-08)"
              active={step === 3}
              onClick={() => setSelected('runc')}
            />

            <TechConnector
              d="M 790 196 L 790 156"
              variant="dashed"
              active={step === 4}
              stepNumber={4}
              stepX={790}
              stepY={176}
              idPrefix="hero-d"
            />

            <TechNode
              x={702}
              y={74}
              width={176}
              height={80}
              title="Containers"
              subtitle="nginx · api (PID 1)"
              glyph="container"
              dashed
              accent="var(--brand)"
              fill="var(--brand-subtle)"
              active={step === 4}
              onClick={() => setSelected('containers')}
            />

            {/* 3. OPERATING SYSTEM BOUNDARY */}
            <RegionBox
              x={12}
              y={322}
              width={896}
              height={78}
              title="Operating System"
              subtitle="Shared across all containers"
              borderStyle="solid"
              stroke="var(--border)"
              titleColor="var(--foreground)"
            />
            <TechNode
              x={28}
              y={346}
              width={864}
              height={42}
              title="Linux Kernel"
              subtitle="namespaces (PID, NET, MNT, UTS, IPC) · cgroups v2 (CPU & RAM) · OverlayFS · netfilter"
              glyph="kernel"
              accent="var(--foreground)"
              active={step === 4}
              onClick={() => setSelected('kernel')}
            />

            <TechConnector
              d="M 790 272 L 790 344"
              variant="dotted"
              active={step === 4}
              idPrefix="hero-d"
            />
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
