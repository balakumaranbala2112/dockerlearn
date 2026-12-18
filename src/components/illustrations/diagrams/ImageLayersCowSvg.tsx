import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Arrow, Bracket, Label, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';
import { cn } from '@/lib/utils';

type CowMode = 'read' | 'write' | 'delete';

const LAYERS: Record<string, HotspotDetails> = {
  upper: {
    title: 'Container Writable Layer (upperdir)',
    subtitle: '0 B initial · Discarded on docker rm',
    description:
      'Every file created or modified by a running container lands exclusively in this private top layer.',
    cliCommand: 'docker diff <container>',
  },
  l3: {
    title: 'COPY . /app (Layer 3)',
    subtitle: '4.2 MB · Read-Only',
    description:
      'Application source files placed near the top so source edits only rebuild this thin top slice.',
  },
  l2: {
    title: 'RUN npm ci --omit=dev (Layer 2)',
    subtitle: '68.4 MB · Read-Only',
    description:
      'Installed package tree locked once and reused across builds until package-lock.json changes.',
  },
  l1: {
    title: 'FROM node:22-alpine (Layer 1)',
    subtitle: '49.1 MB · Read-Only Base',
    description:
      'Base Alpine Linux + Node runtime shared cleanly on disk across every container using this base.',
    cliCommand: 'docker history node:22-alpine',
  },
};

const STEPS = [
  {
    mode: 'read' as CowMode,
    title: '1. Zero-copy Read',
    description:
      'Reading /app/config.json streams directly from read-only Layer 3 with zero duplicate files.',
  },
  {
    mode: 'write' as CowMode,
    title: '2. Copy-on-Write (Copy-Up)',
    description:
      'Editing config.json copies it upward into the dashed writable lid first; Layer 3 stays untouched.',
  },
  {
    mode: 'delete' as CowMode,
    title: '3. Whiteout Delete',
    description:
      'Deleting config.json places a 0-byte .wh.config.json marker in the writable lid to mask the lower file.',
  },
];

export function ImageLayersCowSvg() {
  const isCompact = useIsCompactDiagram();
  const prefersReduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const mode = STEPS[step].mode;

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
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
        {STEPS.map((item, idx) => (
          <button
            key={item.mode}
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep(idx);
            }}
            className={cn(
              'min-h-[36px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              step === idx
                ? 'bg-brand text-brand-foreground'
                : 'bg-surface text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            {item.mode === 'read'
              ? 'Read File'
              : item.mode === 'write'
              ? 'Edit (Copy-Up)'
              : 'Delete (Whiteout)'}
          </button>
        ))}
      </div>

      {isCompact ? (
        <CompactVerticalDiagram
          ariaLabel="Docker image layers and Copy-on-Write"
          hideArrows
          nodes={[
            {
              id: 'upper',
              label: 'Writable Lid (upperdir)',
              sublabel:
                mode === 'write'
                  ? 'Copied-up config.json'
                  : mode === 'delete'
                  ? '.wh.config.json whiteout'
                  : '0 B initial',
              sizeLabel: mode === 'read' ? '0 B' : '12 KB',
              dashed: true,
              fill: 'var(--brand-subtle)',
              stroke: 'var(--brand)',
              accent: 'var(--brand)',
              active: mode !== 'read',
              onClick: () => setSelected('upper'),
            },
            {
              id: 'l3',
              label: 'COPY . /app',
              sublabel: 'Source code',
              sizeLabel: '4.2 MB',
              locked: true,
              fill: 'var(--ch-03-subtle)',
              stroke: 'var(--ch-03)',
              accent: 'var(--ch-03)',
              active: mode === 'read',
              onClick: () => setSelected('l3'),
            },
            {
              id: 'l2',
              label: 'RUN npm ci --omit=dev',
              sublabel: 'Dependencies',
              sizeLabel: '68.4 MB',
              locked: true,
              fill: 'var(--ch-02-subtle)',
              stroke: 'var(--ch-02)',
              accent: 'var(--ch-02)',
              onClick: () => setSelected('l2'),
            },
            {
              id: 'l1',
              label: 'FROM node:22-alpine',
              sublabel: 'Base OS & Node',
              sizeLabel: '49.1 MB',
              locked: true,
              fill: 'var(--ch-04-subtle)',
              stroke: 'var(--ch-04)',
              accent: 'var(--ch-04)',
              onClick: () => setSelected('l1'),
            },
          ]}
        />
      ) : (
        <svg
          viewBox="0 0 980 340"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Docker image layers and Copy-on-Write"
        >
          <SvgArrowDefs />

          {/* Spacious Left Bracket (zero text clipping) */}
          <Bracket
            x={162}
            y={114}
            length={198}
            orientation="left"
            color="var(--muted-foreground)"
            label="Read-only"
            sublabel="121.7 MB total"
          />

          {/* Top Thin Dashed Writable Lid */}
          <motion.g
            initial={prefersReduced ? false : { y: -8, opacity: 0.5 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.25 }}
          >
            <Layer
              x={182}
              y={24}
              width={410}
              height={66}
              label="Container Writable Layer"
              sublabel={
                mode === 'write'
                  ? 'Modified: /app/config.json (copied up)'
                  : mode === 'delete'
                  ? 'Whiteout 0/0 char dev: /app/config.json'
                  : 'Empty until container writes a file'
              }
              sizeLabel={mode === 'read' ? '0 B' : '12 KB'}
              fill="var(--brand-subtle)"
              stroke="var(--brand)"
              accent="var(--brand)"
              dashed
              active={mode !== 'read'}
              onClick={() => setSelected('upper')}
            />
          </motion.g>

          {mode === 'write' && (
            <Arrow
              x1={178}
              y1={142}
              x2={178}
              y2={58}
              curveOffset={-46}
              label="copy-up"
              animatePacket={playing}
              color="var(--brand)"
            />
          )}
          {mode === 'delete' && (
            <Arrow
              x1={178}
              y1={142}
              x2={178}
              y2={58}
              curveOffset={-46}
              label="0/0 hide"
              dashed
              animatePacket={playing}
              color="var(--danger)"
            />
          )}

          {/* Soft Flat Read-Only Image Layers */}
          <Layer
            x={182}
            y={114}
            width={410}
            height={56}
            label="COPY . /app"
            sublabel="config.json + routes/"
            sizeLabel="4.2 MB"
            fill="var(--ch-03-subtle)"
            stroke="var(--ch-03)"
            accent="var(--ch-03)"
            locked
            active={mode === 'read'}
            onClick={() => setSelected('l3')}
          />
          <Layer
            x={182}
            y={184}
            width={410}
            height={56}
            label="RUN npm ci --omit=dev"
            sublabel="Production packages"
            sizeLabel="68.4 MB"
            fill="var(--ch-02-subtle)"
            stroke="var(--ch-02)"
            accent="var(--ch-02)"
            locked
            onClick={() => setSelected('l2')}
          />
          <Layer
            x={182}
            y={254}
            width={410}
            height={56}
            label="FROM node:22-alpine"
            sublabel="Shared OS + Node runtime"
            sizeLabel="49.1 MB"
            fill="var(--ch-04-subtle)"
            stroke="var(--ch-04)"
            accent="var(--ch-04)"
            locked
            onClick={() => setSelected('l1')}
          />

          {/* Right External Leader Annotations with Clean Clearance */}
          <Label
            fromX={600}
            fromY={57}
            toX={654}
            toY={57}
            title={
              mode === 'read'
                ? 'Read / Write Lid'
                : mode === 'write'
                ? 'Copy-Up Triggered'
                : 'Whiteout Placed'
            }
            subtitle={mode === 'delete' ? 'Layer 3 stays 4.2 MB' : 'Discarded on docker rm'}
            color="var(--brand)"
          />

          <Bracket
            x={608}
            y={118}
            length={188}
            orientation="right"
            color="var(--muted-foreground)"
            label="Immutable Lowerdir"
            sublabel="Shared across containers"
          />
        </svg>
      )}

      <FloatingNodeCallout node={selected ? LAYERS[selected] : null} onClose={() => setSelected(null)} />
      <StepControls
        steps={STEPS.map((s) => ({ title: s.title, description: s.description }))}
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
