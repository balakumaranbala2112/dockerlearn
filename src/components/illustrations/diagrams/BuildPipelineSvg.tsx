import { useEffect, useState } from 'react';
import { DiagramDefs, RegionBox, TechConnector, TechNode } from '../diagramKit';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  context: {
    title: 'Project Workspace vs Filtered Build Context',
    subtitle: 'Local CLI (.dockerignore runs BEFORE transfer)',
    description:
      'Docker CLI inspects .dockerignore on your laptop first so heavy node_modules/, .git/, and .env secrets are never packaged or sent.',
    cliCommand: 'docker build -t api:1.4.0 .',
  },
  buildkit: {
    title: 'BuildKit DAG & Layer Cache Engine',
    subtitle: 'CACHE HIT vs CACHE MISS',
    description:
      'Evaluates Dockerfile instructions sequentially. Unchanged base and dependency steps reuse cached snapshots; the first changed instruction invalidates subsequent layers.',
  },
  image: {
    title: 'Committed Immutable OCI Image (api:1.4.0)',
    subtitle: 'Content-Addressable SHA256 Layers',
    description:
      'Final read-only layer stack + JSON runtime config (ENV, USER, EXPOSE, CMD) tagged and stored in local BuildKit/containerd store.',
    cliCommand: 'docker history api:1.4.0',
  },
};

const STEPS = [
  {
    title: '1. CLI reads Dockerfile & filters .dockerignore locally',
    description: 'Files matching .dockerignore (`node_modules`, `.git`, `.env`) are excluded locally before any transfer.',
  },
  {
    title: '2. Slim Build Context streams to BuildKit',
    description: 'Only ~4 MB of required manifests and source code cross into the BuildKit daemon.',
  },
  {
    title: '3. BuildKit checks cache hash on each instruction',
    description: 'Base OS and `npm ci` match `CACHE HIT`; edited `COPY . .` misses and executes.',
  },
  {
    title: '4. Read-only OCI layers commit into api:1.4.0',
    description: 'BuildKit tags the locked immutable layer stack ready for `docker run` or `docker push`.',
  },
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
            { id: 'context', label: 'Workspace + .dockerignore', sublabel: 'Excludes .git, .env, node_modules', icon: 'package', arrowLabel: '~4 MB context', fill: 'var(--ch-01-subtle)', stroke: 'var(--ch-01)', accent: 'var(--ch-01)', active: step <= 1, onClick: () => setSelected('context') },
            { id: 'buildkit', label: 'BuildKit DAG Cache Check', sublabel: 'L1 & L2 HIT · L3 COPY . . MISS', icon: 'cpu', arrowLabel: 'commit stack', fill: 'var(--ch-02-subtle)', stroke: 'var(--ch-02)', accent: 'var(--ch-02)', active: step === 2, onClick: () => setSelected('buildkit') },
            { id: 'image', label: 'api:1.4.0 OCI Image', sublabel: 'Read-only tagged layer stack', sizeLabel: '44 MB', icon: 'layers', locked: true, fill: 'var(--ch-03-subtle)', stroke: 'var(--ch-03)', accent: 'var(--ch-03)', active: step === 3, onClick: () => setSelected('image') },
          ]}
        />
      ) : (
        <svg viewBox="0 0 980 340" className="h-auto w-full select-none" role="img" aria-label="Docker build pipeline showing .dockerignore filtering, context streaming, BuildKit cache DAG, and final image">
          <DiagramDefs idPrefix="bp-d" />

          {/* Stage 1: Project Directory + .dockerignore */}
          <RegionBox
            x={16}
            y={18}
            width={254}
            height={304}
            title="1. Local Workspace (.)"
            subtitle=".dockerignore filter"
            stroke="var(--ch-01)"
            titleColor="var(--ch-01)"
          />
          <TechNode
            x={32}
            y={56}
            width={222}
            height={54}
            title="Dockerfile + package*.json"
            subtitle="Included cleanly"
            badge="SEND"
            glyph="cli"
            accent="var(--ch-01)"
            active={step === 0}
            onClick={() => setSelected('context')}
          />
          <TechNode
            x={32}
            y={122}
            width={222}
            height={54}
            title="src/server.ts"
            subtitle="App source (~4 MB)"
            badge="SEND"
            glyph="cli"
            accent="var(--brand)"
            active={step === 0}
            onClick={() => setSelected('context')}
          />
          <TechNode
            x={32}
            y={192}
            width={222}
            height={54}
            title="node_modules/ (520 MB)"
            subtitle="Dropped by .dockerignore"
            glyph="lock"
            accent="var(--danger)"
            dashed
            onClick={() => setSelected('context')}
          />
          <TechNode
            x={32}
            y={254}
            width={222}
            height={54}
            title=".git/ + .env secrets"
            subtitle="Blocked before upload"
            glyph="lock"
            accent="var(--danger)"
            dashed
            onClick={() => setSelected('context')}
          />

          <TechConnector
            d="M 270 116 L 344 116"
            label="~4 MB stream"
            labelX={307}
            labelY={98}
            active={step >= 1}
            animatePacket={playing && step === 1}
            idPrefix="bp-d"
          />

          {/* Stage 2: BuildKit Layer Evaluation */}
          <RegionBox
            x={346}
            y={18}
            width={346}
            height={304}
            title="2. BuildKit Cache Graph"
            subtitle="Step-by-step checksum check"
            borderStyle="dashed"
            stroke="var(--ch-02)"
            titleColor="var(--ch-02)"
          />
          <TechNode
            x={364}
            y={56}
            width={310}
            height={66}
            title="L1: FROM node:22-alpine"
            subtitle="Base hash unchanged"
            badge="CACHE HIT"
            glyph="lock"
            accent="var(--ch-06)"
            active={step === 2}
            onClick={() => setSelected('buildkit')}
          />
          <TechNode
            x={364}
            y={136}
            width={310}
            height={66}
            title="L2: COPY package* + npm ci"
            subtitle="Lockfile unchanged -> reused!"
            badge="CACHE HIT"
            glyph="lock"
            accent="var(--ch-06)"
            active={step === 2}
            onClick={() => setSelected('buildkit')}
          />
          <TechNode
            x={364}
            y={218}
            width={310}
            height={74}
            title="L3: COPY ./src ."
            subtitle="File edit detected -> re-executes"
            badge="CACHE MISS"
            glyph="build"
            accent="var(--brand)"
            fill="var(--brand-subtle)"
            active={step === 2}
            onClick={() => setSelected('buildkit')}
          />

          <TechConnector
            d="M 692 170 L 750 170"
            label="commit"
            labelX={721}
            labelY={152}
            active={step === 3}
            animatePacket={playing && step === 3}
            idPrefix="bp-d"
          />

          {/* Stage 3: Final OCI Image */}
          <RegionBox
            x={752}
            y={46}
            width={214}
            height={244}
            title="3. OCI Image Stack"
            subtitle="api:1.4.0 (44 MB)"
            stroke="var(--ch-03)"
            titleColor="var(--ch-03)"
          />
          <TechNode
            x={768}
            y={88}
            width={182}
            height={54}
            title="Layer 3 (src/)"
            subtitle="Rebuilt · Read-only"
            glyph="storage"
            accent="var(--brand)"
            active={step === 3}
            onClick={() => setSelected('image')}
          />
          <TechNode
            x={768}
            y={152}
            width={182}
            height={54}
            title="Layer 2 (node_modules)"
            subtitle="Cached · Read-only"
            glyph="lock"
            accent="var(--ch-06)"
            active={step === 3}
            onClick={() => setSelected('image')}
          />
          <TechNode
            x={768}
            y={216}
            width={182}
            height={54}
            title="Layer 1 (Alpine Base)"
            subtitle="Cached · Read-only"
            glyph="lock"
            accent="var(--ch-03)"
            active={step === 3}
            onClick={() => setSelected('image')}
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
