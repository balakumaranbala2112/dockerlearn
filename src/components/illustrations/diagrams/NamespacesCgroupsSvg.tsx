import { useEffect, useState } from 'react';
import { DiagramDefs, RegionBox, TechConnector, TechNode } from '../diagramKit';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  pid: {
    title: 'PID Namespace (Process Isolation)',
    subtitle: 'Container PID 1 <-> Host PID 4812',
    description:
      'Gives the container its own process table starting at PID 1 so it cannot inspect or kill sibling host processes.',
    cliCommand: 'docker exec api ps aux',
  },
  net: {
    title: 'NET Namespace (Network Isolation)',
    subtitle: 'Private lo (127.0.0.1) + eth0 -> veth',
    description:
      'Separates routing tables, ports, and localhost loopback inside each container.',
    cliCommand: 'docker exec api ip addr',
  },
  mnt: {
    title: 'MNT & UTS Namespaces',
    subtitle: 'OverlayFS root (/) + Container Hostname',
    description:
      'Mounts the image layers and container volumes cleanly without exposing unrelated host directories.',
  },
  cgroups: {
    title: 'cgroups v2 Resource Quotas',
    subtitle: '--memory=512m · --cpus=1.5 · --pids-limit=200',
    description:
      'Kernel controller capping RAM (prevents OOM host crashes), CPU CFS shares, and max child processes.',
    cliCommand: 'docker stats --no-stream',
  },
  seccomp: {
    title: 'Capabilities Drop + seccomp-bpf',
    subtitle: 'Drops NET_ADMIN / SYS_MODULE · Blocks 44+ syscalls',
    description:
      'Enforces least-privilege kernel access so even root inside a container cannot load host kernel modules or reboot hardware.',
    cliCommand: 'docker run --cap-drop=ALL myorg/api',
  },
};

const STEPS = [
  {
    title: '1. Linux Namespaces isolate what a container can see',
    description:
      'PID, NET, and MNT namespaces give Container A its own PID 1, private localhost/eth0, and isolated root folder.',
  },
  {
    title: '2. cgroups v2 enforce CPU, RAM & PID limits',
    description:
      'cgroups measure and cap resource usage per container so one memory leak cannot starve sibling containers.',
  },
  {
    title: '3. Capabilities & seccomp filter kernel syscalls',
    description:
      'Allowed app syscalls reach the shared Linux kernel directly while dangerous root syscalls are blocked.',
  },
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
    }, 2500);
    return () => window.clearInterval(t);
  }, [playing]);

  return (
    <div>
      {isCompact ? (
        <CompactVerticalDiagram
          ariaLabel="Namespaces, cgroups, and seccomp isolation"
          nodes={[
            { id: 'pid', label: 'PID + NET + MNT Namespaces', sublabel: 'Own PID 1, eth0, and rootfs', icon: 'container', dashed: true, fill: 'var(--ch-04-subtle)', stroke: 'var(--ch-04)', accent: 'var(--ch-04)', active: step === 0, onClick: () => setSelected('pid') },
            { id: 'cg', label: 'cgroups v2 Resource Caps', sublabel: '--memory=512m · --cpus=1.5', icon: 'cpu', fill: 'var(--ch-06-subtle)', stroke: 'var(--ch-06)', accent: 'var(--ch-06)', active: step === 1, onClick: () => setSelected('cgroups') },
            { id: 'sec', label: 'seccomp-bpf + Shared Kernel', sublabel: '44+ dangerous syscalls blocked', icon: 'shield', locked: true, fill: 'var(--ch-08-subtle)', stroke: 'var(--ch-08)', accent: 'var(--ch-08)', active: step === 2, onClick: () => setSelected('seccomp') },
          ]}
        />
      ) : (
        <svg
          viewBox="0 0 980 390"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Linux namespaces, cgroups v2 quotas, and seccomp syscall filtering"
        >
          <DiagramDefs idPrefix="iso-d" />

          <RegionBox
            x={14}
            y={12}
            width={952}
            height={366}
            title="Linux Host Machine (Container Isolation Stack)"
            subtitle="Visibility + Resource Quotas + Syscall Security"
            stroke="var(--ch-02)"
            titleColor="var(--ch-02)"
          />

          {/* Column 1: Namespaces (What container sees) */}
          <RegionBox
            x={32}
            y={50}
            width={340}
            height={226}
            title="1. Namespaces"
            subtitle="Visibility"
            borderStyle="dashed"
            stroke="var(--ch-04)"
            titleColor="var(--ch-04)"
          />
          <TechNode
            x={48}
            y={86}
            width={308}
            height={54}
            title="PID Namespace: sees PID 1 (node)"
            subtitle="Host kernel maps -> Host PID 4812"
            glyph="container"
            accent="var(--ch-04)"
            active={step === 0}
            onClick={() => setSelected('pid')}
          />
          <TechNode
            x={48}
            y={150}
            width={308}
            height={54}
            title="NET Namespace: private eth0 + lo"
            subtitle="172.18.0.2 + separate :8080 table"
            glyph="network"
            accent="var(--ch-05)"
            active={step === 0}
            onClick={() => setSelected('net')}
          />
          <TechNode
            x={48}
            y={214}
            width={308}
            height={50}
            title="MNT + UTS Namespaces"
            subtitle="Isolated / OverlayFS root + hostname"
            glyph="storage"
            accent="var(--ch-04)"
            active={step === 0}
            onClick={() => setSelected('mnt')}
          />

          {/* Column 2: cgroups v2 (How much it can use) */}
          <RegionBox
            x={398}
            y={50}
            width={266}
            height={226}
            title="2. cgroups v2"
            subtitle="Resource Caps"
            borderStyle="dotted"
            stroke="var(--ch-06)"
            titleColor="var(--ch-06)"
          />
          <TechNode
            x={414}
            y={86}
            width={234}
            height={54}
            title="RAM Cap (--memory 512m)"
            subtitle="Triggers Exit 137 on OOM"
            glyph="kernel"
            accent="var(--ch-06)"
            active={step === 1}
            onClick={() => setSelected('cgroups')}
          />
          <TechNode
            x={414}
            y={150}
            width={234}
            height={54}
            title="CPU Cap (--cpus 1.5)"
            subtitle="Limits CFS CPU quota"
            glyph="runtime"
            accent="var(--ch-06)"
            active={step === 1}
            onClick={() => setSelected('cgroups')}
          />
          <TechNode
            x={414}
            y={214}
            width={234}
            height={50}
            title="PIDs Limit (--pids-limit)"
            subtitle="Stops fork bombs safely"
            glyph="lock"
            accent="var(--ch-06)"
            active={step === 1}
            onClick={() => setSelected('cgroups')}
          />

          {/* Column 3: seccomp + Capabilities */}
          <RegionBox
            x={688}
            y={50}
            width={260}
            height={226}
            title="3. Security Filter"
            subtitle="Kernel Gate"
            borderStyle="dashed"
            stroke="var(--ch-08)"
            titleColor="var(--ch-08)"
          />
          <TechNode
            x={704}
            y={94}
            width={228}
            height={74}
            title="Linux Capabilities Drop"
            subtitle="Strips SYS_ADMIN, SYS_MODULE"
            glyph="lock"
            accent="var(--ch-08)"
            active={step === 2}
            onClick={() => setSelected('seccomp')}
          />
          <TechNode
            x={704}
            y={182}
            width={228}
            height={74}
            title="seccomp-bpf Profile"
            subtitle="Blocks ~44 risky syscalls"
            glyph="lock"
            accent="var(--ch-08)"
            active={step === 2}
            onClick={() => setSelected('seccomp')}
          />

          {/* Connectors into Shared Kernel */}
          <TechConnector d="M 372 162 L 396 162" active={step === 0 || step === 1} animatePacket={playing && step <= 1} idPrefix="iso-d" />
          <TechConnector d="M 664 162 L 686 162" active={step === 1 || step === 2} animatePacket={playing && step >= 1} idPrefix="iso-d" />
          <TechConnector d="M 531 276 L 531 302" label="allowed syscalls" labelX={600} labelY={292} active={step === 2} animatePacket={playing && step === 2} idPrefix="iso-d" />
          <TechConnector d="M 818 276 L 818 302" variant="dotted" label="blocked: EPERM" labelX={754} labelY={292} color="var(--danger)" active={step === 2} idPrefix="iso-d" />

          {/* Bottom Shared Host Linux Kernel */}
          <TechNode
            x={32}
            y={304}
            width={916}
            height={58}
            title="Shared Host Linux Kernel (Zero Hypervisor)"
            subtitle="Every container executes native kernel calls inside its filtered namespace + cgroup boundary"
            glyph="kernel"
            accent="var(--foreground)"
            active={step === 2}
            onClick={() => setSelected('seccomp')}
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
