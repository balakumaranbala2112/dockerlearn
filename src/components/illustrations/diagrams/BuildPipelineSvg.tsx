import { useEffect, useState } from 'react';
import { Arrow, Label, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  context: {
    title: 'Project Folder + Dockerfile',
    subtitle: 'Local Build Workspace (.)',
    description: 'Contains source code, manifests, and your Dockerfile instructions on disk before upload.',
    cliCommand: 'docker build -t api:1.4.0 .',
  },
  ignore: {
    title: '.dockerignore Filter',
    subtitle: 'Drops .git, node_modules, .env Locally',
    description: 'Excludes heavy or secret files BEFORE streaming context bytes to the builder daemon.',
  },
  buildkit: {
    title: 'Context Stream -> BuildKit DAG',
    subtitle: 'Cache HIT vs Cache MISS',
    description: 'Transfers the filtered context via gRPC, evaluates instructions in parallel, and reuses unchanged layer snapshots.',
  },
  image: {
    title: 'Tagged OCI Image',
    subtitle: 'Locked Immutable Stack',
    description: 'Commits final read-only layer diffs with config JSON and SHA256 digest.',
    cliCommand: 'docker images',
  },
};

const STEPS = [
  { title: '1. Read Project + Dockerfile', description: 'docker build starts at the project folder and reads instructions from Dockerfile.' },
  { title: '2. Filter Locally via .dockerignore', description: 'BuildKit strips node_modules, .git, and secrets locally before transferring any build context.' },
  { title: '3. Stream Context & Check Cache', description: 'Filtered files stream to BuildKit, which matches unchanged base and dependency hashes as CACHED.' },
  { title: '4. Commit Immutable Image', description: 'Only changed diffs execute and lock into tagged read-only image layers (api:1.4.0).' },
];

export function BuildPipelineSvg() {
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
          ariaLabel="Docker build pipeline"
          nodes={[
            { id: 'context', label: 'Project + Dockerfile', sublabel: 'Source files + build recipe', icon: 'package', arrowLabel: 'filter locally', fill: 'var(--ch-01-subtle)', stroke: 'var(--ch-01)', accent: 'var(--ch-01)', active: step === 0, onClick: () => setSelected('context') },
            { id: 'ignore', label: '.dockerignore Filter', sublabel: 'Drops .git & node_modules', sizeLabel: 'Before stream', icon: 'shield', arrowLabel: 'stream filtered', fill: 'var(--ch-08-subtle)', stroke: 'var(--ch-08)', accent: 'var(--ch-08)', active: step === 1, onClick: () => setSelected('ignore') },
            { id: 'buildkit', label: 'BuildKit LLB DAG', sublabel: 'Checks layer cache HIT/MISS', icon: 'cpu', arrowLabel: 'commit layers', fill: 'var(--ch-02-subtle)', stroke: 'var(--ch-02)', accent: 'var(--ch-02)', active: step === 2, onClick: () => setSelected('buildkit') },
            { id: 'image', label: 'api:1.4.0 Image', sublabel: 'Immutable OCI stack', sizeLabel: '44 MB', icon: 'layers', locked: true, fill: 'var(--ch-03-subtle)', stroke: 'var(--ch-03)', accent: 'var(--ch-03)', active: step === 3, onClick: () => setSelected('image') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 280" className="h-auto w-full select-none" role="img" aria-label="Docker build pipeline horizontal diagram">
        <SvgArrowDefs />

        <Layer
          x={20}
          y={76}
          width={205}
          height={90}
          label="Project + Dockerfile"
          sublabel="Local Folder & Recipe"
          fill="var(--ch-01-subtle)"
          stroke="var(--ch-01)"
          accent="var(--ch-01)"
          icon="package"
          active={step === 0}
          onClick={() => setSelected('context')}
        />
        <Arrow x1={225} y1={121} x2={275} y2={121} label="filter" active={step >= 1} animatePacket={step === 1 || playing} />

        <Layer
          x={279}
          y={76}
          width={190}
          height={90}
          label=".dockerignore"
          sublabel="Drops .git & .env"
          fill="var(--ch-08-subtle)"
          stroke="var(--ch-08)"
          accent="var(--ch-08)"
          icon="shield"
          active={step === 1}
          onClick={() => setSelected('ignore')}
        />
        <Arrow x1={469} y1={121} x2={520} y2={121} label="stream" active={step >= 2} animatePacket={step === 2 || playing} />

        <Layer
          x={524}
          y={76}
          width={205}
          height={90}
          label="BuildKit LLB DAG"
          sublabel="Cache HIT vs MISS"
          fill="var(--ch-02-subtle)"
          stroke="var(--ch-02)"
          accent="var(--ch-02)"
          icon="cpu"
          active={step === 2}
          onClick={() => setSelected('buildkit')}
        />
        <Arrow x1={729} y1={121} x2={778} y2={121} label="commit" active={step >= 3} animatePacket={step === 3 || playing} />

        <Layer
          x={782}
          y={76}
          width={178}
          height={90}
          label="api:1.4.0 Image"
          sublabel="Immutable Layers"
          sizeLabel="44 MB"
          fill="var(--ch-03-subtle)"
          stroke="var(--ch-03)"
          accent="var(--ch-03)"
          icon="layers"
          locked
          active={step === 3}
          onClick={() => setSelected('image')}
        />

        <Label fromX={374} fromY={166} toX={374} toY={216} title="Filters before network upload" subtitle="Avoids shipping 500 MB node_modules" align="center" color="var(--ch-08)" />
        <Label fromX={626} fromY={166} toX={626} toY={216} title="COPY package*.json first" subtitle="Preserves npm ci cache across edits" align="center" color="var(--ch-02)" />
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
