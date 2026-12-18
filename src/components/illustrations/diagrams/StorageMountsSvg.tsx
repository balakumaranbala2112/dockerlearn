import { useEffect, useState } from 'react';
import { Arrow, Container, Host, Label, Layer, SvgArrowDefs, Volume } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';
import { cn } from '@/lib/utils';

const DETAILS: Record<string, HotspotDetails> = {
  volume: {
    title: 'Named Volume (pgdata)',
    subtitle: '/var/lib/docker/volumes/pgdata/_data',
    description: 'Docker-managed persistent disk storage completely independent of container lifecycles. Survives docker rm safely.',
    cliCommand: 'docker run -v pgdata:/var/lib/postgresql/data postgres:16',
  },
  bind: {
    title: 'Bind Mount (./src -> /app/src)',
    subtitle: 'Direct Host Directory Link',
    description: 'Reflects live editor saves immediately inside the container for local development. Shadows whatever sat in that container path.',
    cliCommand: 'docker run -v ./src:/app/src node-dev',
  },
  tmpfs: {
    title: 'tmpfs Mount (Linux RAM Only)',
    subtitle: 'Volatile Host Memory',
    description: 'Fast ephemeral memory filesystem for session keys or scratch secrets; never written to host hard drives.',
    cliCommand: 'docker run --mount type=tmpfs,dst=/run/secrets api',
  },
  upperdir: {
    title: 'Container Writable Lid (No Mount)',
    subtitle: 'Ephemeral Scratch Space',
    description: 'Deleted permanently whenever you run docker rm or upgrade an image tag.',
  },
};

const STEPS = [
  { title: '1. Container Running (All Tiers Active)', description: 'Reads and writes route straight to their mounted targets: Named Volume, Host folder, or Host RAM.' },
  { title: '2. Simulate docker rm (Container Replaced)', description: 'The writable lid vanishes permanently, tmpfs RAM clears, while Named Volumes and Bind Mounts keep every file intact.' },
];

export function StorageMountsSvg() {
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
  const containerRemoved = step === 1;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setStep(0)}
          className={cn(
            'min-h-[36px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
            !containerRemoved
              ? 'bg-brand text-brand-foreground'
              : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground'
          )}
        >
          Container Running
        </button>
        <button
          type="button"
          onClick={() => setStep(1)}
          className={cn(
            'min-h-[36px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
            containerRemoved
              ? 'bg-danger text-destructive-foreground'
              : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground'
          )}
        >
          Simulate docker rm
        </button>
      </div>

      {isCompact ? (
        <CompactVerticalDiagram
          ariaLabel="Volumes vs Bind Mounts vs tmpfs"
          nodes={[
            { id: 'upper', label: containerRemoved ? 'Container Removed' : 'Running Container', sublabel: containerRemoved ? 'upperdir wiped!' : 'Writable top lid', dashed: true, arrowLabel: 'mounts', fill: 'var(--brand-subtle)', stroke: 'var(--brand)', accent: 'var(--brand)', active: !containerRemoved, onClick: () => setSelected('upperdir') },
            { id: 'vol', label: 'Named Volume: pgdata', sublabel: 'Survives docker rm cleanly', icon: 'volume', fill: 'var(--ch-06-subtle)', stroke: 'var(--ch-06)', accent: 'var(--ch-06)', active: true, onClick: () => setSelected('volume') },
            { id: 'bind', label: 'Bind Mount: ./src', sublabel: 'Direct host folder link', icon: 'package', fill: 'var(--ch-02-subtle)', stroke: 'var(--ch-02)', accent: 'var(--ch-02)', active: true, onClick: () => setSelected('bind') },
            { id: 'tmpfs', label: containerRemoved ? 'tmpfs RAM (Cleared)' : 'tmpfs RAM Mount', sublabel: 'Volatile memory only', icon: 'cpu', dashed: true, fill: 'var(--ch-04-subtle)', stroke: 'var(--ch-04)', accent: 'var(--ch-04)', active: !containerRemoved, onClick: () => setSelected('tmpfs') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 340" className="h-auto w-full select-none" role="img" aria-label="Docker volumes vs bind mounts vs tmpfs">
        <SvgArrowDefs />

        {/* Left: Container Box */}
        <Container
          x={28}
          y={74}
          width={290}
          height={186}
          title={containerRemoved ? 'Container Removed' : 'Running Container'}
          subtitle={containerRemoved ? 'Upperdir wiped!' : '/app/src · /var/lib/pg · /tmp'}
          writableLabel={containerRemoved ? 'upperdir WIPED' : 'thin writable lid'}
          active={!containerRemoved}
          onClick={() => setSelected('upperdir')}
        />

        {/* Right: Host Storage Destinations */}
        <Host x={440} y={20} width={514} height={298} title="Host Kernel & Storage" subtitle={containerRemoved ? 'After docker rm' : 'Live mounts'}>
          <Volume
            x={468}
            y={64}
            width={458}
            height={66}
            label="Named Volume: pgdata (Survives!)"
            sublabel="/var/lib/docker/volumes/pgdata/_data"
            active
            onClick={() => setSelected('volume')}
          />

          <Layer
            x={468}
            y={144}
            width={458}
            height={66}
            label="Bind Mount: ./src (Host Files Intact)"
            sublabel="Live two-way edit sync from host folder"
            fill="var(--ch-02-subtle)"
            stroke="var(--ch-02)"
            accent="var(--ch-02)"
            icon="package"
            onClick={() => setSelected('bind')}
          />

          <Layer
            x={468}
            y={224}
            width={458}
            height={66}
            label={containerRemoved ? 'tmpfs RAM (Cleared Safely)' : 'tmpfs Mount (Host RAM Only)'}
            sublabel="Zero disk writes for transient keys"
            fill={containerRemoved ? 'var(--surface-elevated)' : 'var(--ch-04-subtle)'}
            stroke={containerRemoved ? 'var(--border)' : 'var(--ch-04)'}
            accent="var(--ch-04)"
            dashed
            icon="cpu"
            dimmed={containerRemoved}
            onClick={() => setSelected('tmpfs')}
          />
        </Host>

        {/* Horizontal connection arrows */}
        <Arrow x1={318} y1={104} x2={464} y2={97} label="-v pgdata:/data" active color="var(--ch-06)" animatePacket={playing && !containerRemoved} />
        <Arrow x1={318} y1={168} x2={464} y2={177} label="-v ./src:/app" active color="var(--ch-02)" animatePacket={playing && !containerRemoved} />
        <Arrow x1={318} y1={226} x2={464} y2={257} label="--tmpfs /run" active={!containerRemoved} dashed color="var(--ch-04)" />

        <Label
          fromX={173}
          fromY={260}
          toX={173}
          toY={310}
          title={containerRemoved ? 'Volumes never vanish on rm' : 'Never store DB rows in upperdir'}
          align="center"
          color={containerRemoved ? 'var(--success)' : 'var(--brand)'}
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
