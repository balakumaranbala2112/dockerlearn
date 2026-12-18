import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { DiagramDefs, RegionBox, TechConnector, TechNode } from '@/components/illustrations/diagramKit';
import { cn } from '@/lib/utils';

type PipelinePhase = 'all' | 'build' | 'image' | 'runtime';

const PHASE_CAPTIONS: Record<PipelinePhase, { title: string; detail: string }> = {
  all: {
    title: 'End-to-End Docker Build & Run Pipeline',
    detail:
      'Docker separates image creation (Build Phase) from container execution (Runtime Phase), sharing immutable layers safely.',
  },
  build: {
    title: '1. Build Phase (Dockerfile + Context -> BuildKit)',
    detail:
      '`docker build` streams only allowed workspace files (`.dockerignore` applied) + Dockerfile steps into BuildKit.',
  },
  image: {
    title: '2. Read-Only Image Artifacts (Stacked Immutable Layers)',
    detail:
      'Each instruction produces a cached, content-addressed filesystem layer stacked into one tagged OCI Docker Image.',
  },
  runtime: {
    title: '3. Runtime Phase (`docker run` -> Isolated Container)',
    detail:
      'Launching the image mounts a thin writable container layer on top, allocates namespaces + networking, and starts PID 1.',
  },
};

export function DockerfileToContainerFlowSvg() {
  const [phase, setPhase] = useState<PipelinePhase>('all');
  const prefersReducedMotion = useReducedMotion();

  const buildActive = phase === 'all' || phase === 'build';
  const imageActive = phase === 'all' || phase === 'image';
  const runActive = phase === 'all' || phase === 'runtime';

  return (
    <div className="space-y-4">
      {/* Phase focus selector */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Pipeline focus stages">
        {(
          [
            ['all', 'Complete Flow'],
            ['build', 'Build Phase'],
            ['image', 'Immutable Image'],
            ['runtime', 'Runtime Container'],
          ] as [PipelinePhase, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={phase === key}
            onClick={() => setPhase(key)}
            className={cn(
              'min-h-[36px] rounded-full px-3.5 py-1 text-[13px] font-semibold transition-colors cursor-pointer',
              phase === key
                ? 'bg-brand text-brand-foreground'
                : 'bg-surface text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Desktop Wide Architectural Flow */}
      <div className="hidden md:block">
        <svg
          viewBox="0 0 1040 315"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Architecture diagram showing Dockerfile and Build Context entering docker build / BuildKit, outputting read-only Image Layers, and launching via docker run into a running container with a writable layer."
        >
          <DiagramDefs idPrefix="home-flow" />

          {/* Build Phase Boundary */}
          <RegionBox
            x={12}
            y={18}
            width={388}
            height={278}
            title="Build Phase"
            subtitle="docker build"
            borderStyle="dashed"
            stroke={phase === 'build' ? 'var(--brand)' : 'var(--border)'}
          />

          <TechNode
            x={26}
            y={58}
            width={182}
            height={68}
            title="Dockerfile"
            subtitle="FROM · COPY · RUN"
            glyph="cli"
            accent="var(--brand)"
            active={buildActive}
          />

          <TechNode
            x={26}
            y={152}
            width={182}
            height={68}
            title="Build Context"
            subtitle=".dockerignore filtered"
            glyph="storage"
            accent="var(--brand)"
            active={buildActive}
          />

          <TechNode
            x={238}
            y={104}
            width={146}
            height={78}
            title="BuildKit"
            subtitle="Runs build steps"
            badge="Builder"
            glyph="build"
            accent="var(--brand)"
            active={buildActive}
          />

          <TechConnector
            idPrefix="home-flow"
            d="M 208 92 L 238 128"
            active={buildActive}
            animatePacket={!prefersReducedMotion && buildActive}
          />
          <TechConnector
            idPrefix="home-flow"
            d="M 208 186 L 238 158"
            active={buildActive}
            animatePacket={!prefersReducedMotion && buildActive}
          />

          {/* Connector: Build Phase -> Image Artifact */}
          <TechConnector
            idPrefix="home-flow"
            d="M 384 143 L 462 143"
            label="produces"
            labelX={423}
            labelY={129}
            active={buildActive || imageActive}
            animatePacket={!prefersReducedMotion && (buildActive || imageActive)}
          />

          {/* Immutable Image Artifact Boundary */}
          <RegionBox
            x={462}
            y={18}
            width={220}
            height={278}
            title="Docker Image"
            subtitle="Read-only OCI"
            borderStyle="solid"
            stroke={phase === 'image' ? 'var(--ch-03)' : 'var(--border)'}
          />

          <TechNode
            x={480}
            y={60}
            width={184}
            height={56}
            title="Layer 3: App Source"
            subtitle="COPY . . · 4 MB"
            badge="Lock"
            glyph="lock"
            accent="var(--ch-03)"
            active={imageActive}
          />
          <TechNode
            x={480}
            y={128}
            width={184}
            height={56}
            title="Layer 2: Dependencies"
            subtitle="npm ci · 38 MB"
            badge="Lock"
            glyph="lock"
            accent="var(--ch-03)"
            active={imageActive}
          />
          <TechNode
            x={480}
            y={196}
            width={184}
            height={56}
            title="Layer 1: Base OS"
            subtitle="node:22-alpine · 50 MB"
            badge="Lock"
            glyph="storage"
            accent="var(--ch-03)"
            active={imageActive}
          />

          {/* Connector: Image -> Runtime Phase */}
          <TechConnector
            idPrefix="home-flow"
            d="M 682 143 L 760 143"
            label="docker run"
            labelX={721}
            labelY={129}
            active={runActive}
            animatePacket={!prefersReducedMotion && runActive}
          />

          {/* Runtime Phase Boundary */}
          <RegionBox
            x={760}
            y={18}
            width={268}
            height={278}
            title="Runtime Phase"
            subtitle="Container PID 1"
            borderStyle="dashed"
            stroke={phase === 'runtime' ? 'var(--ch-05)' : 'var(--border)'}
          />

          <TechNode
            x={776}
            y={62}
            width={236}
            height={66}
            title="Thin Writable Layer"
            subtitle="Ephemeral Copy-on-Write"
            dashed
            badge="R/W"
            glyph="container"
            accent="var(--brand)"
            active={runActive}
          />

          <TechNode
            x={776}
            y={144}
            width={236}
            height={62}
            title="Namespaces"
            subtitle="Isolated PID · MNT · veth0"
            glyph="network"
            accent="var(--ch-05)"
            active={runActive}
          />

          <TechNode
            x={776}
            y={220}
            width={236}
            height={58}
            title="Running Application"
            subtitle="node server.js · :3000"
            badge="Up"
            glyph="runtime"
            accent="var(--success)"
            active={runActive}
          />
        </svg>
      </div>

      {/* Responsive Mobile Vertical Pipeline */}
      <div className="space-y-3 md:hidden">
        <div className="space-y-2 rounded-2xl bg-surface/65 p-4">
          <p className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
            1. Build Phase (docker build)
          </p>
          <p className="text-sm text-foreground">
            <strong>Dockerfile</strong> + filtered <strong>Build Context</strong> feed{' '}
            <strong>BuildKit</strong>.
          </p>
        </div>
        <div className="space-y-2 rounded-2xl bg-surface/65 p-4">
          <p className="font-mono text-[13px] font-semibold uppercase tracking-wider text-ch-03">
            2. Immutable OCI Image (Read-only)
          </p>
          <p className="text-sm text-foreground">
            Outputs locked stacked layers: <strong>Base (50 MB)</strong> +{' '}
            <strong>Dependencies (38 MB)</strong> + <strong>App (4 MB)</strong>.
          </p>
        </div>
        <div className="space-y-2 rounded-2xl bg-surface/65 p-4">
          <p className="font-mono text-[13px] font-semibold uppercase tracking-wider text-ch-05">
            3. Runtime Phase (docker run)
          </p>
          <p className="text-sm text-foreground">
            Adds a <strong>thin writable layer</strong> + isolated namespaces +{' '}
            <strong>Running App (:3000)</strong>.
          </p>
        </div>
      </div>

      <motion.div
        key={phase}
        initial={prefersReducedMotion ? false : { opacity: 0.7, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="rounded-xl bg-surface/65 px-4 py-3 text-sm"
      >
        <span className="font-semibold text-foreground">{PHASE_CAPTIONS[phase].title}: </span>
        <span className="text-prose">{PHASE_CAPTIONS[phase].detail}</span>
      </motion.div>
    </div>
  );
}
