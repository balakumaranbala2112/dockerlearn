import { useEffect, useState } from 'react';
import { Arrow, Bracket, GroupRegion, Label, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  builder: {
    title: 'Stage 1: AS builder (~920 MB Discarded)',
    subtitle: 'FROM node:22 AS builder',
    description: 'Contains TypeScript compiler, gcc build tools, test suites, and devDependencies needed only to compile static bundles or binaries.',
  },
  copyFrom: {
    title: 'COPY --from=builder /app/dist ./dist',
    subtitle: 'Cross-Stage Artifact Transfer (~4 MB)',
    description: 'Pulls only compiled production output across into a pristine runtime stage, leaving compilers and source bloat behind.',
    cliCommand: 'COPY --from=builder /app/dist ./dist',
  },
  runtime: {
    title: 'Stage 2: Production Image (~42 MB Shipped)',
    subtitle: 'FROM node:22-alpine (or Distroless)',
    description: 'Tiny attack surface, fast registry pulls, and zero build tooling inside production.',
    cliCommand: 'docker images myorg/api',
  },
};

const STEPS = [
  { title: '1. Compile inside Builder stage (~920 MB)', description: 'Stage 1 installs full SDKs and compiles TypeScript, Go, or Rust binaries cleanly inside BuildKit.' },
  { title: '2. Copy only artifacts into Runtime stage', description: 'COPY --from=builder extracts strictly the compiled /dist folder or static binary into Stage 2.' },
  { title: '3. Discard Builder bloat (>90% smaller image)', description: 'Only Stage 2 is tagged and pushed (~42 MB instead of ~920 MB), slashing pulls and CVE counts.' },
];

export function MultiStageBuildSvg() {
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
          ariaLabel="Multi-stage build comparison"
          nodes={[
            { id: 'builder', label: 'Stage 1: AS builder', sublabel: 'SDK + gcc + devDependencies', sizeLabel: '920 MB', dashed: true, arrowLabel: 'COPY --from', fill: 'var(--surface)', stroke: 'var(--danger)', accent: 'var(--danger)', active: step === 0, onClick: () => setSelected('builder') },
            { id: 'copy', label: 'Compiled /app/dist', sublabel: 'Copied cleanly to Stage 2', sizeLabel: '4 MB', icon: 'package', arrowLabel: 'ship only', fill: 'var(--brand-subtle)', stroke: 'var(--brand)', accent: 'var(--brand)', active: step >= 1, onClick: () => setSelected('copyFrom') },
            { id: 'runtime', label: 'Stage 2: Alpine Runtime', sublabel: 'Final production image', sizeLabel: '42 MB', icon: 'layers', locked: true, fill: 'var(--success-subtle)', stroke: 'var(--success)', accent: 'var(--success)', active: step === 2, onClick: () => setSelected('runtime') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 350" className="h-auto w-full select-none" role="img" aria-label="Multi-stage build horizontal comparison">
        <SvgArrowDefs />

        {/* Left: Discarded Builder Stage Group */}
        <GroupRegion
          x={74}
          y={12}
          width={334}
          height={270}
          title="Stage 1: AS builder"
          subtitle="Discarded"
          stroke="var(--danger)"
          titleColor="var(--danger)"
          fill="var(--surface)"
          fillOpacity={0.35}
        />
        <Bracket x={64} y={54} length={218} orientation="left" color="var(--danger)" label="~920 MB" sublabel="Dropped" />

        <Layer
          x={86}
          y={54}
          width={310}
          height={60}
          label="npm run build -> /app/dist"
          sublabel="Compiled output only"
          sizeLabel="4 MB"
          fill="var(--success-subtle)"
          stroke="var(--success)"
          accent="var(--success)"
          active={step === 0 || step === 1}
          onClick={() => setSelected('builder')}
        />
        <Layer
          x={86}
          y={130}
          width={310}
          height={60}
          label="devDependencies + tsc"
          sublabel="Build tools left behind"
          sizeLabel="410 MB"
          fill="var(--surface)"
          stroke="var(--border)"
          dashed
          dimmed={step >= 2}
          onClick={() => setSelected('builder')}
        />
        <Layer
          x={86}
          y={206}
          width={310}
          height={60}
          label="FROM node:22 (Debian + gcc)"
          sublabel="Full compiler toolchain"
          sizeLabel="506 MB"
          fill="var(--surface)"
          stroke="var(--border)"
          dashed
          dimmed={step >= 2}
          onClick={() => setSelected('builder')}
        />

        {/* Arrow across stages */}
        <Arrow
          x1={396}
          y1={84}
          x2={556}
          y2={112}
          label="COPY --from=builder"
          active={step >= 1}
          animatePacket={step === 1 || playing}
          color="var(--brand)"
        />

        {/* Right: Shipped Runtime Stage Group */}
        <GroupRegion
          x={550}
          y={36}
          width={334}
          height={224}
          title="Stage 2: Final Production Image"
          stroke="var(--success)"
          titleColor="var(--success)"
          fill="var(--success-subtle)"
          fillOpacity={0.22}
        />
        <Bracket x={896} y={84} length={166} orientation="right" color="var(--success)" label="~42 MB" sublabel="95% smaller" />

        <Layer
          x={562}
          y={84}
          width={310}
          height={72}
          label="COPY --from=builder /app/dist"
          sublabel="Non-root app binary + static assets"
          sizeLabel="4 MB"
          fill="var(--brand-subtle)"
          stroke="var(--brand)"
          accent="var(--brand)"
          locked
          active={step >= 1}
          onClick={() => setSelected('copyFrom')}
        />
        <Layer
          x={562}
          y={174}
          width={310}
          height={72}
          label="FROM node:22-alpine (Runtime)"
          sublabel="Zero gcc, npm cache, or dev tools"
          sizeLabel="38 MB"
          fill="var(--ch-04-subtle)"
          stroke="var(--ch-04)"
          accent="var(--ch-04)"
          locked
          active={step === 2}
          onClick={() => setSelected('runtime')}
        />

        <Label fromX={717} fromY={248} toX={717} toY={304} title="Only Stage 2 pushes to Docker Hub" subtitle="Faster deploys & drastically fewer CVEs" align="center" color="var(--success)" />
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
