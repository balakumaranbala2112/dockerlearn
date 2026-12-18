import { useEffect, useState } from 'react';
import { DiagramDefs, RegionBox, TechConnector, TechNode } from '../diagramKit';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';

const DETAILS: Record<string, HotspotDetails> = {
  created: {
    title: 'Created State',
    subtitle: 'docker create (or Step 1 of docker run)',
    description:
      'Docker writes the container config, allocates the writable OverlayFS upperdir, and prepares veth interfaces, without starting PID 1 yet.',
    cliCommand: 'docker create --name web -p 8080:80 nginx:alpine',
  },
  running: {
    title: 'Running State',
    subtitle: 'docker start / docker run (PID 1 active)',
    description:
      'PID 1 executes inside isolated namespaces and cgroups. The container remains Running until PID 1 exits, crashes, pauses, or receives SIGTERM/SIGKILL.',
    cliCommand: 'docker run -d --name web -p 8080:80 nginx:alpine',
  },
  paused: {
    title: 'Paused State',
    subtitle: 'docker pause / docker unpause',
    description:
      'Linux cgroups v2 freezer suspends all container threads in memory. RAM and network sockets remain allocated; docker unpause resumes immediately.',
    cliCommand: 'docker pause web && docker unpause web',
  },
  restarting: {
    title: 'Restarting State',
    subtitle: '--restart policy (always | unless-stopped | on-failure)',
    description:
      'After an unexpected crash or OOMKilled exit, dockerd enters exponential backoff before invoking containerd + runc to restart PID 1.',
    cliCommand: 'docker run -d --restart unless-stopped api:1.0',
  },
  exited: {
    title: 'Exited State',
    subtitle: 'Exit 0 (clean) · Exit 1 (app error) · Exit 137 (SIGKILL / OOM)',
    description:
      'PID 1 has terminated. Container stdout/stderr logs and any files written in the writable top layer remain readable until docker rm.',
    cliCommand: 'docker stop -t 10 web',
  },
  dead: {
    title: 'Dead State',
    subtitle: 'Unrecoverable Daemon / Storage / Hook Failure',
    description:
      'A partially broken container where deletion or runtime teardown failed cleanly. Needs manual inspection or forced removal.',
    cliCommand: 'docker rm -f <container>',
  },
  removed: {
    title: 'Removed',
    subtitle: 'docker rm (or --rm auto-cleanup)',
    description:
      'Deletes the container metadata and its ephemeral writable layer from disk. Base OCI image layers and named volumes remain untouched.',
    cliCommand: 'docker rm web',
  },
};

const STEPS = [
  {
    title: '1. Create & Start (Created -> Running)',
    description:
      'docker create prepares container metadata and filesystem; docker start launches PID 1. docker run performs both transitions in one command.',
  },
  {
    title: '2. Pause & Unpause (cgroups freezer)',
    description:
      'docker pause freezes all processes in RAM without closing sockets; docker unpause resumes execution immediately.',
  },
  {
    title: '3. Stop Gracefully or Crash-Restart (SIGTERM / --restart)',
    description:
      'docker stop sends SIGTERM (10s grace before SIGKILL -> Exited 137). Non-zero exits trigger Restarting if a --restart policy matches.',
  },
  {
    title: '4. Recover, Die, or Remove cleanly',
    description:
      'Exited containers can restart via docker start or be deleted via docker rm (--rm automates this). Unrecoverable cleanup errors land in Dead.',
  },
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
    }, 2600);
    return () => window.clearInterval(t);
  }, [playing]);

  return (
    <div>
      {isCompact ? (
        <svg
          viewBox="0 0 380 610"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Container lifecycle states and transitions"
        >
          <DiagramDefs idPrefix="life-m" />
          <RegionBox
            x={10}
            y={8}
            width={360}
            height={594}
            title="Container State Machine"
            subtitle="7 OCI / Engine states"
            stroke="var(--ch-02)"
          />
          <TechNode x={28} y={44} width={210} height={54} title="Created" subtitle="docker create" glyph="build" accent="var(--ch-01)" active={step === 0} onClick={() => setSelected('created')} />
          <TechConnector d="M 133 98 L 133 130" label="start" labelX={164} labelY={114} active={step === 0} animatePacket={playing} idPrefix="life-m" />

          <TechNode x={28} y={132} width={210} height={58} title="Running" subtitle="PID 1 executing" glyph="container" dashed accent="var(--brand)" fill="var(--brand-subtle)" active={step <= 1} onClick={() => setSelected('running')} />
          <TechNode x={256} y={136} width={102} height={50} title="Paused" subtitle="freezer" glyph="lock" accent="var(--warning)" active={step === 1} onClick={() => setSelected('paused')} />
          <TechConnector d="M 238 161 L 256 161" variant="bidirectional" active={step === 1} color="var(--warning)" idPrefix="life-m" />

          <TechConnector d="M 133 190 L 133 236" label="SIGTERM / exit" labelX={188} labelY={212} active={step === 2} color="var(--warning)" idPrefix="life-m" />
          <TechConnector d="M 210 190 L 290 236" variant="dashed" label="crash + policy" labelX={292} labelY={212} active={step === 2} idPrefix="life-m" />

          <TechNode x={28} y={238} width={196} height={58} title="Exited" subtitle="Exit 0 / 137" glyph="daemon" accent="var(--muted-foreground)" active={step >= 2} onClick={() => setSelected('exited')} />
          <TechNode x={244} y={238} width={114} height={58} title="Restarting" subtitle="backoff" glyph="runtime" accent="var(--ch-05)" active={step === 2} onClick={() => setSelected('restarting')} />

          <TechConnector d="M 133 296 L 133 346" label="docker rm / --rm" labelX={192} labelY={322} active={step === 3} color="var(--danger)" idPrefix="life-m" />
          <TechConnector d="M 294 296 L 294 346" variant="dotted" label="fatal error" labelX={294} labelY={322} active={step === 3} color="var(--danger)" idPrefix="life-m" />

          <TechNode x={28} y={348} width={196} height={54} title="Removed" subtitle="Writable layer deleted" glyph="storage" dashed accent="var(--danger)" active={step === 3} onClick={() => setSelected('removed')} />
          <TechNode x={244} y={348} width={114} height={54} title="Dead" subtitle="rm -f" glyph="lock" accent="var(--danger)" active={step === 3} onClick={() => setSelected('dead')} />

          <TechNode
            x={28}
            y={426}
            width={330}
            height={156}
            title="Key Lifecycle Rules"
            subtitle="run = create + start · logs persist in Exited"
            glyph="kernel"
            accent="var(--ch-04)"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 980 430"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Complete Docker container lifecycle diagram across Created, Running, Paused, Restarting, Exited, Dead, and Removed states"
        >
          <DiagramDefs idPrefix="life-d" />

          <RegionBox
            x={14}
            y={12}
            width={952}
            height={406}
            title="Container State Machine (Click Any State)"
            subtitle="docker create -> run -> pause -> restart -> stop -> rm"
            stroke="var(--ch-02)"
            titleColor="var(--ch-02)"
          />

          <TechNode
            x={292}
            y={48}
            width={186}
            height={60}
            title="Paused"
            subtitle="cgroups freezer (RAM held)"
            glyph="lock"
            accent="var(--warning)"
            active={step === 1}
            onClick={() => setSelected('paused')}
          />

          <TechNode
            x={34}
            y={174}
            width={168}
            height={74}
            title="Created"
            subtitle="Metadata + rootfs ready"
            glyph="build"
            accent="var(--ch-01)"
            active={step === 0}
            onClick={() => setSelected('created')}
          />

          <TechConnector
            d="M 202 211 L 288 211"
            label="docker start"
            labelX={245}
            labelY={194}
            active={step === 0}
            animatePacket={playing && step === 0}
            stepNumber={1}
            stepX={245}
            stepY={232}
            idPrefix="life-d"
          />

          <TechConnector
            d="M 118 174 C 118 118, 250 118, 304 168"
            variant="dashed"
            label="docker run (create + start)"
            labelX={184}
            labelY={108}
            color="var(--ch-01)"
            active={step === 0}
            idPrefix="life-d"
          />

          <TechNode
            x={292}
            y={168}
            width={186}
            height={86}
            title="Running"
            subtitle="PID 1 executing live"
            badge={step <= 1 ? 'ACTIVE' : undefined}
            glyph="container"
            dashed
            accent="var(--brand)"
            fill="var(--brand-subtle)"
            active={step <= 1}
            onClick={() => setSelected('running')}
          />

          <TechConnector
            d="M 385 168 L 385 110"
            variant="bidirectional"
            label="pause / unpause"
            labelX={444}
            labelY={138}
            color="var(--warning)"
            active={step === 1}
            animatePacket={playing && step === 1}
            idPrefix="life-d"
          />

          <TechConnector
            d="M 478 211 L 568 211"
            label="SIGTERM (10s) -> SIGKILL"
            labelX={523}
            labelY={190}
            color="var(--warning)"
            active={step === 2}
            animatePacket={playing && step === 2}
            stepNumber={3}
            stepX={523}
            stepY={232}
            idPrefix="life-d"
          />

          <TechNode
            x={572}
            y={174}
            width={176}
            height={74}
            title="Exited"
            subtitle="Exit 0 / 1 / 137 · logs kept"
            glyph="daemon"
            accent="var(--muted-foreground)"
            active={step >= 2}
            onClick={() => setSelected('exited')}
          />

          <TechConnector
            d="M 748 211 L 804 211"
            label="rm / --rm"
            labelX={776}
            labelY={192}
            color="var(--danger)"
            active={step === 3}
            animatePacket={playing && step === 3}
            idPrefix="life-d"
          />

          <TechNode
            x={808}
            y={174}
            width={140}
            height={74}
            title="Removed"
            subtitle="Upperdir deleted"
            glyph="storage"
            dashed
            accent="var(--danger)"
            active={step === 3}
            onClick={() => setSelected('removed')}
          />

          <TechNode
            x={306}
            y={324}
            width={190}
            height={72}
            title="Restarting"
            subtitle="Backoff retry (--restart)"
            glyph="runtime"
            accent="var(--ch-05)"
            active={step === 2}
            onClick={() => setSelected('restarting')}
          />

          <TechNode
            x={572}
            y={324}
            width={176}
            height={72}
            title="Dead"
            subtitle="Unrecoverable error (rm -f)"
            glyph="lock"
            accent="var(--danger)"
            active={step === 3}
            onClick={() => setSelected('dead')}
          />

          <TechConnector
            d="M 432 254 L 432 322"
            variant="dashed"
            label="crash + policy"
            labelX={486}
            labelY={290}
            color="var(--ch-05)"
            active={step === 2}
            idPrefix="life-d"
          />
          <TechConnector
            d="M 356 322 L 356 256"
            label="restarted"
            labelX={304}
            labelY={290}
            color="var(--ch-05)"
            active={step === 2}
            idPrefix="life-d"
          />

          <TechConnector
            d="M 624 172 C 624 114, 496 114, 466 168"
            variant="dashed"
            label="docker start / restart"
            labelX={564}
            labelY={108}
            color="var(--ch-06)"
            active={step === 3}
            idPrefix="life-d"
          />

          <TechConnector
            d="M 496 360 L 570 360"
            variant="dotted"
            label="fatal failure"
            labelX={533}
            labelY={344}
            color="var(--danger)"
            active={step === 3}
            idPrefix="life-d"
          />

          <TechConnector
            d="M 748 360 C 878 360, 878 310, 878 250"
            variant="dashed"
            label="docker rm -f"
            labelX={868}
            labelY={314}
            color="var(--danger)"
            active={step === 3}
            idPrefix="life-d"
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
