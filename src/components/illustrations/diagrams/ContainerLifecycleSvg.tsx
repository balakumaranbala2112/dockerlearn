import { useEffect, useState } from 'react';
import { DiagramDefs, TechConnector } from '../diagramKit';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';

const DETAILS: Record<string, HotspotDetails> = {
  created: {
    title: 'Created State',
    subtitle: 'docker create (or Step 1 of docker run)',
    description:
      'Docker writes the container metadata config, allocates the thin writable OverlayFS upperdir, and prepares virtual interfaces, without starting PID 1 yet.',
    cliCommand: 'docker create --name web -p 8080:80 nginx:alpine',
  },
  running: {
    title: 'Running State',
    subtitle: 'docker start / docker run (PID 1 live)',
    description:
      'PID 1 executes inside isolated Linux namespaces and cgroups. The container stays Running until PID 1 exits, crashes, pauses, or receives SIGTERM/SIGKILL.',
    cliCommand: 'docker run -d --name web -p 8080:80 nginx:alpine',
  },
  paused: {
    title: 'Paused State',
    subtitle: 'docker pause / docker unpause',
    description:
      'cgroups freezer suspends every process thread in RAM without releasing memory or closing sockets; docker unpause resumes immediately.',
    cliCommand: 'docker pause web && docker unpause web',
  },
  restarting: {
    title: 'Restarting State',
    subtitle: '--restart policy (unless-stopped | always | on-failure)',
    description:
      'Automatic daemon backoff after an unexpected crash or OOM exit. Differs from manual `docker restart web`, which stops and starts even whenHealthy.',
    cliCommand: 'docker run -d --restart unless-stopped api:1.0',
  },
  exited: {
    title: 'Exited State',
    subtitle: 'Exit 0 (clean) · Exit 1 (app error) · Exit 137 (SIGKILL / OOM)',
    description:
      'PID 1 terminated, so CPU/RAM use is 0. However, the container still exists on disk with its logs and writable upperdir intact and can be started again.',
    cliCommand: 'docker stop -t 10 web',
  },
  dead: {
    title: 'Dead State',
    subtitle: 'Unrecoverable Daemon / Storage Teardown Error',
    description:
      'A broken container whose runtime cleanup or device unmount failed cleanly. Requires manual host cleanup or `docker rm -f`.',
    cliCommand: 'docker rm -f <container>',
  },
  removed: {
    title: 'Removed',
    subtitle: 'docker rm (or --rm auto-delete on exit)',
    description:
      'Deletes container config metadata and destroys its ephemeral writable layer. Read-only OCI image layers and named volumes remain intact.',
    cliCommand: 'docker rm web',
  },
};

const STEPS = [
  {
    title: '1. Create & Start (or `docker run` shortcut)',
    description:
      '`docker create` prepares namespaces and the writable layer (Created); `docker start` boots PID 1 (Running). `docker run` executes both in one command.',
  },
  {
    title: '2. Pause, Unpause & Manual Restart',
    description:
      '`docker pause` freezes threads via cgroups (`unpause` resumes). `docker restart` sends SIGTERM then restarts PID 1 cleanly.',
  },
  {
    title: '3. Stop / Crash -> Exited vs Restarting Loop',
    description:
      '`docker stop` sends SIGTERM (10s grace, then SIGKILL -> Exit 137). An exited container still exists on disk; a `--restart` policy triggers Restarting backoff.',
  },
  {
    title: '4. Recover (`docker start`), Remove (`docker rm`), or Fail (`Dead`)',
    description:
      'Stopped containers can resume with `docker start` or be permanently deleted via `docker rm` (`--rm` runs this automatically). Unrecoverable teardown errors land in Dead.',
  },
];

interface StatePillProps {
  cx: number;
  cy: number;
  w: number;
  h: number;
  title: string;
  subtitle: string;
  accent: string;
  fill?: string;
  dashed?: boolean;
  active?: boolean;
  onClick: () => void;
}

function StatePill({
  cx,
  cy,
  w,
  h,
  title,
  subtitle,
  accent,
  fill = 'var(--surface-elevated)',
  dashed = false,
  active = false,
  onClick,
}: StatePillProps) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  return (
    <g
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      style={{ cursor: 'pointer' }}
      className="focus:outline-none"
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={h / 2}
        fill={fill}
        stroke={active ? 'var(--brand)' : accent}
        strokeWidth={active ? 2.6 : 1.8}
        strokeDasharray={dashed ? '6 4' : undefined}
      />
      <circle cx={x + 22} cy={cy - 7} r={5} fill={accent} />
      <text
        x={x + 34}
        y={cy - 2}
        fill="var(--foreground)"
        fontSize="15.5"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        {title}
      </text>
      <text
        x={cx}
        y={cy + 16}
        textAnchor="middle"
        fill="var(--muted-foreground)"
        fontSize="12.5"
        fontFamily="var(--font-mono)"
      >
        {subtitle}
      </text>
    </g>
  );
}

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
          viewBox="0 0 380 620"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Container lifecycle state machine across all 7 states"
        >
          <DiagramDefs idPrefix="life-m" />
          <StatePill cx={190} cy={46} w={236} h={58} title="Created" subtitle="docker create" accent="var(--ch-01)" active={step === 0} onClick={() => setSelected('created')} />
          <TechConnector d="M 190 75 L 190 116" label="docker start" labelX={242} labelY={98} active={step === 0} animatePacket={playing && step === 0} idPrefix="life-m" />

          <StatePill cx={190} cy={150} w={260} h={64} title="Running" subtitle="PID 1 active (run = create + start)" accent="var(--brand)" fill="var(--brand-subtle)" active={step <= 1} onClick={() => setSelected('running')} />
          <TechConnector d="M 190 182 L 190 222" label="pause / unpause" labelX={250} labelY={204} variant="bidirectional" color="var(--warning)" active={step === 1} idPrefix="life-m" />

          <StatePill cx={190} cy={254} w={224} h={56} title="Paused" subtitle="cgroups freezer" accent="var(--warning)" active={step === 1} onClick={() => setSelected('paused')} />

          <TechConnector d="M 120 182 C 44 220, 44 316, 110 348" label="SIGTERM / exit" labelX={72} labelY={312} color="var(--warning)" active={step === 2} idPrefix="life-m" />
          <TechConnector d="M 272 182 C 344 220, 344 316, 286 348" variant="dashed" label="crash + --restart" labelX={298} labelY={312} color="var(--ch-05)" active={step === 2} idPrefix="life-m" />

          <StatePill cx={106} cy={380} w={172} h={58} title="Exited" subtitle="Logs & disk kept" accent="var(--muted-foreground)" active={step >= 2} onClick={() => setSelected('exited')} />
          <StatePill cx={280} cy={380} w={164} h={58} title="Restarting" subtitle="Backoff retry" accent="var(--ch-05)" active={step === 2} onClick={() => setSelected('restarting')} />

          <TechConnector d="M 106 409 L 106 462" label="docker rm / --rm" labelX={168} labelY={438} color="var(--danger)" active={step === 3} idPrefix="life-m" />
          <TechConnector d="M 280 409 L 280 462" variant="dotted" label="fatal error" labelX={318} labelY={438} color="var(--danger)" active={step === 3} idPrefix="life-m" />

          <StatePill cx={106} cy={494} w={172} h={58} title="Removed" subtitle="Layer deleted" accent="var(--danger)" dashed active={step === 3} onClick={() => setSelected('removed')} />
          <StatePill cx={280} cy={494} w={164} h={58} title="Dead" subtitle="rm -f needed" accent="var(--danger)" active={step === 3} onClick={() => setSelected('dead')} />

          <text x="190" y="566" textAnchor="middle" fill="var(--foreground)" fontSize="13.5" fontWeight="700" fontFamily="var(--font-diagram)">
            Solid = CLI command · Dashed = Daemon policy / --rm
          </text>
          <text x="190" y="588" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12.5" fontFamily="var(--font-mono)">
            Exited still exists on disk · Removed deletes upperdir
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 980 460"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Docker container lifecycle state machine across Created, Running, Paused, Restarting, Exited, Dead, and Removed states"
        >
          <DiagramDefs idPrefix="life-d" />

          {/* Soft state-machine canvas */}
          <rect
            x={10}
            y={10}
            width={960}
            height={440}
            rx={22}
            fill="var(--surface)"
            fillOpacity={0.35}
            stroke="var(--border)"
            strokeWidth={1.4}
          />
          <text x="32" y="38" fill="var(--ch-02)" fontSize="15.5" fontWeight="700" fontFamily="var(--font-diagram)">
            Container Lifecycle State Machine (Click Any State)
          </text>
          <text x="948" y="38" textAnchor="end" fill="var(--muted-foreground)" fontSize="13" fontFamily="var(--font-mono)">
            7 states · commands vs daemon transitions
          </text>

          {/* Initial entry marker */}
          <circle cx={42} cy={220} r={9} fill="var(--ch-01)" />
          <text x="42" y="250" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12.5" fontFamily="var(--font-mono)">
            Image
          </text>
          <TechConnector
            d="M 52 220 L 104 220"
            label="create"
            labelX={78}
            labelY={204}
            active={step === 0}
            idPrefix="life-d"
          />

          {/* 1. Created */}
          <StatePill
            cx={188}
            cy={220}
            w={164}
            h={68}
            title="Created"
            subtitle="rootfs allocated"
            accent="var(--ch-01)"
            active={step === 0}
            onClick={() => setSelected('created')}
          />

          {/* Direct docker run shortcut */}
          <TechConnector
            d="M 42 208 C 68 78, 340 78, 412 182"
            variant="dashed"
            label="docker run (create + start in one step)"
            labelX={226}
            labelY={90}
            color="var(--ch-01)"
            active={step === 0}
            animatePacket={playing && step === 0}
            idPrefix="life-d"
          />

          {/* Created -> Running */}
          <TechConnector
            d="M 270 220 L 352 220"
            label="docker start"
            labelX={311}
            labelY={204}
            active={step === 0}
            animatePacket={playing && step === 0}
            idPrefix="life-d"
          />

          {/* 2. Running (Central active state) */}
          <StatePill
            cx={446}
            cy={220}
            w={186}
            h={76}
            title="Running"
            subtitle="PID 1 executing live"
            accent="var(--brand)"
            fill="var(--brand-subtle)"
            active={step <= 1}
            onClick={() => setSelected('running')}
          />

          {/* 3. Paused (Upper bidirectional freezer) */}
          <StatePill
            cx={446}
            cy={78}
            w={186}
            h={58}
            title="Paused"
            subtitle="cgroups freezer"
            accent="var(--warning)"
            active={step === 1}
            onClick={() => setSelected('paused')}
          />
          <TechConnector
            d="M 446 182 L 446 109"
            variant="bidirectional"
            label="pause / unpause"
            labelX={382}
            labelY={146}
            color="var(--warning)"
            active={step === 1}
            animatePacket={playing && step === 1}
            idPrefix="life-d"
          />

          {/* Running -> Exited */}
          <TechConnector
            d="M 539 220 L 642 220"
            label="stop / kill / exit"
            labelX={590}
            labelY={204}
            color="var(--warning)"
            active={step === 2}
            animatePacket={playing && step === 2}
            idPrefix="life-d"
          />

          {/* 4. Exited */}
          <StatePill
            cx={736}
            cy={220}
            w={186}
            h={68}
            title="Exited"
            subtitle="Logs & upperdir kept"
            accent="var(--muted-foreground)"
            active={step >= 2}
            onClick={() => setSelected('exited')}
          />

          {/* Exited -> Running recovery loop */}
          <TechConnector
            d="M 736 186 C 736 112, 578 112, 514 182"
            variant="dashed"
            label="docker start / docker restart (reuses container)"
            labelX={690}
            labelY={118}
            color="var(--ch-06)"
            active={step === 3}
            animatePacket={playing && step === 3}
            idPrefix="life-d"
          />

          {/* Exited -> Removed */}
          <TechConnector
            d="M 780 254 L 842 326"
            label="docker rm / --rm"
            labelX={854}
            labelY={288}
            color="var(--danger)"
            active={step === 3}
            animatePacket={playing && step === 3}
            idPrefix="life-d"
          />

          {/* 5. Restarting (Lower loop) */}
          <StatePill
            cx={446}
            cy={364}
            w={196}
            h={66}
            title="Restarting"
            subtitle="--restart crash backoff"
            accent="var(--ch-05)"
            active={step === 2}
            onClick={() => setSelected('restarting')}
          />
          <TechConnector
            d="M 484 258 L 484 329"
            variant="dashed"
            label="crash + policy"
            labelX={538}
            labelY={296}
            color="var(--ch-05)"
            active={step === 2}
            animatePacket={playing && step === 2}
            idPrefix="life-d"
          />
          <TechConnector
            d="M 408 329 L 408 260"
            label="restart ok"
            labelX={358}
            labelY={296}
            color="var(--ch-05)"
            active={step === 2}
            idPrefix="life-d"
          />

          {/* 6. Dead (Fatal engine state) */}
          <StatePill
            cx={676}
            cy={364}
            w={146}
            h={64}
            title="Dead"
            subtitle="Teardown error"
            accent="var(--danger)"
            active={step === 3}
            onClick={() => setSelected('dead')}
          />
          <TechConnector
            d="M 544 364 L 601 364"
            variant="dotted"
            label="fatal"
            labelX={573}
            labelY={348}
            color="var(--danger)"
            active={step === 3}
            idPrefix="life-d"
          />
          <TechConnector
            d="M 749 364 L 786 364"
            variant="dashed"
            label="rm -f"
            labelX={767}
            labelY={348}
            color="var(--danger)"
            active={step === 3}
            idPrefix="life-d"
          />

          {/* 7. Removed (Terminal dashed state) */}
          <StatePill
            cx={872}
            cy={364}
            w={166}
            h={64}
            title="Removed"
            subtitle="Upperdir purged"
            accent="var(--danger)"
            dashed
            active={step === 3}
            onClick={() => setSelected('removed')}
          />

          {/* Bottom legend */}
          <text x="32" y="428" fill="var(--muted-foreground)" fontSize="13" fontFamily="var(--font-diagram)">
            Legend: Solid line = Explicit CLI command · Dashed = Policy / Recovery / --rm · Dotted = Engine teardown failure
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
