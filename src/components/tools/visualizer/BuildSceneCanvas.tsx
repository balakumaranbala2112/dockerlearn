import { motion, useReducedMotion } from 'framer-motion';
import type { BuildInstructionStep, BuildStackPreset } from './presets';
import {
  Arrow,
  Container,
  GroupRegion,
  Label,
  Layer,
  SvgArrowDefs,
  WhaleFreeIcon,
} from '@/components/illustrations/primitives';
import { SketchBox, SketchLine } from '@/components/illustrations/roughEngine';
import { useIsCompactDiagram } from '@/components/illustrations/useIllustrationLayout';

interface BuildSceneCanvasProps {
  preset: BuildStackPreset;
  stepIdx: number;
  simulateCodeEdit: boolean;
  noCache: boolean;
  isPlaying: boolean;
  onSelectStep: (idx: number) => void;
}

function getCacheLabel(
  step: BuildInstructionStep,
  simulateCodeEdit: boolean,
  noCache: boolean
): 'CACHE HIT' | 'CACHE MISS' {
  if (noCache) return 'CACHE MISS';
  if (simulateCodeEdit) {
    return step.rebuildAfterCodeEdit === 'HIT' ? 'CACHE HIT' : 'CACHE MISS';
  }
  return step.freshStatus === 'CACHED' ? 'CACHE HIT' : 'CACHE MISS';
}

function getStepFlavor(step: BuildInstructionStep) {
  const instr = step.instruction.trim();
  const isRun = step.kind === 'run' || instr.startsWith('RUN ');
  const isCopy = instr.startsWith('COPY ') || instr.startsWith('ADD ');
  const isMeta = instr.startsWith('WORKDIR ') || instr.startsWith('CMD ') || instr.startsWith('ENV ') || instr.startsWith('EXPOSE ');
  const isFrom = instr.startsWith('FROM ');
  const isContext = step.stage === 'context';
  return { isRun, isCopy, isMeta, isFrom, isContext };
}

export function BuildSceneCanvas({
  preset,
  stepIdx,
  simulateCodeEdit,
  noCache,
  isPlaying,
  onSelectStep,
}: BuildSceneCanvasProps) {
  const isCompact = useIsCompactDiagram();
  const prefersReduced = useReducedMotion();
  const steps = preset.steps;
  const activeStep = steps[stepIdx] ?? steps[0];
  const { isRun, isCopy, isMeta, isFrom, isContext } = getStepFlavor(activeStep);

  // Stack items include all committed layers up to stepIdx plus CMD metadata once reached
  const visibleLayers = steps
    .slice(0, stepIdx + 1)
    .filter((s) => s.createsLayer || s.stage === 'export');

  const isBuildFinished = stepIdx === steps.length - 1;
  const cacheTag = getCacheLabel(activeStep, simulateCodeEdit, noCache);

  const chipLabel = isCopy
    ? activeStep.addedPaths[0]?.split('/').pop() || 'files'
    : activeStep.instruction.replace(/^COPY\s+/, '').slice(0, 18);

  if (isCompact) {
    const keptSlice = preset.contextKept.slice(0, 4);
    const ignoredSlice = preset.contextIgnored.slice(0, 2);
    const layerH = 52;
    const layerGap = 8;
    const layersHeight = Math.max(70, visibleLayers.length * (layerH + layerGap));
    const midY = 232;
    const stackStartY = 368;
    const totalH = stackStartY + layersHeight + 84;

    return (
      <svg
        viewBox={`0 0 360 ${totalH}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label={`Docker build scene for ${preset.imageTag}`}
      >
        <SvgArrowDefs />

        {/* 1. Build Context Folder */}
        <GroupRegion
          x={12}
          y={10}
          width={336}
          height={196}
          title="Build context folder"
          subtitle=".dockerignore"
          stroke="var(--ch-01)"
          titleColor="var(--ch-01)"
          fill="var(--surface)"
          fillOpacity={0.35}
        />
        {keptSlice.map((file, idx) => (
          <text
            key={file}
            x={28}
            y={56 + idx * 22}
            fill="var(--foreground)"
            fontSize="13.5"
            fontFamily="var(--font-mono)"
          >
            + {file}
          </text>
        ))}
        {ignoredSlice.map((ignored, idx) => {
          const yPos = 152 + idx * 22;
          return (
            <g key={ignored} style={{ opacity: 0.45 }}>
              <text
                x={28}
                y={yPos}
                fill="var(--muted-foreground)"
                fontSize="13"
                fontFamily="var(--font-mono)"
              >
                {ignored}
              </text>
              <SketchLine
                x1={28}
                y1={yPos - 4}
                x2={270}
                y2={yPos - 4}
                stroke="var(--muted-foreground)"
                strokeWidth={1.3}
              />
            </g>
          );
        })}

        {/* 2. Active Step Action */}
        <Arrow
          x1={180}
          y1={208}
          x2={180}
          y2={midY + 6}
          label={isCopy ? 'COPY chip' : isRun ? 'temp container' : isContext ? 'stream' : 'apply'}
          active
          animatePacket={isPlaying || isCopy || isRun}
        />

        {isRun ? (
          <Container
            x={24}
            y={midY + 12}
            width={312}
            height={88}
            title="Build container (ephemeral)"
            subtitle={activeStep.instruction.slice(0, 34)}
            writableLabel="RUN executes"
            active
          />
        ) : (
          <Layer
            x={24}
            y={midY + 16}
            width={312}
            height={74}
            label={isCopy ? `Copying: ${chipLabel}` : isFrom ? 'Pull/load base layers' : activeStep.instruction.slice(0, 26)}
            sublabel={isMeta ? 'Metadata only (0 B)' : activeStep.diffBadge ?? activeStep.sizeLabel}
            fill={isCopy ? 'var(--brand-subtle)' : 'var(--ch-02-subtle)'}
            stroke={isCopy ? 'var(--brand)' : 'var(--ch-02)'}
            accent={isCopy ? 'var(--brand)' : 'var(--ch-02)'}
            dashed={isCopy || isMeta}
            active
          />
        )}

        <Arrow
          x1={180}
          y1={midY + 102}
          x2={180}
          y2={stackStartY - 8}
          label={activeStep.createsLayer ? 'commit layer' : 'write config'}
          active
          color="var(--ch-03)"
        />

        {/* 3. Image Stack */}
        <GroupRegion
          x={12}
          y={stackStartY}
          width={336}
          height={layersHeight + 64}
          title={isBuildFinished ? `Image: ${preset.imageTag}` : 'Image layers'}
          subtitle={preset.totalSize}
          stroke="var(--ch-03)"
          titleColor="var(--ch-03)"
          fill="var(--surface)"
          fillOpacity={0.28}
        />

        {[...visibleLayers].reverse().map((layer, idx) => {
          const ly = stackStartY + 38 + idx * (layerH + layerGap);
          const layerIdx = steps.findIndex((s) => s.id === layer.id);
          const badge = getCacheLabel(layer, simulateCodeEdit, noCache);
          const isMetaRow = layer.sizeLabel.includes('0 B');
          return (
            <Layer
              key={layer.id}
              x={24}
              y={ly}
              width={312}
              height={layerH}
              label={layer.instruction.slice(0, 24)}
              sublabel={layer.diffBadge ?? `${badge}`}
              sizeLabel={isMetaRow ? '0 B' : layer.sizeLabel}
              fill={
                isMetaRow
                  ? 'var(--surface-elevated)'
                  : badge === 'CACHE HIT'
                    ? 'var(--success-subtle)'
                    : 'var(--brand-subtle)'
              }
              stroke={
                isMetaRow
                  ? 'var(--muted-foreground)'
                  : badge === 'CACHE HIT'
                    ? 'var(--success)'
                    : 'var(--brand)'
              }
              accent={badge === 'CACHE HIT' ? 'var(--success)' : 'var(--brand)'}
              dashed={isMetaRow}
              locked={!isMetaRow}
              active={layerIdx === stepIdx}
              onClick={() => onSelectStep(layerIdx)}
            />
          );
        })}
      </svg>
    );
  }

  // Desktop horizontal canvas
  return (
    <svg
      viewBox="0 0 980 456"
      className="h-auto w-full select-none"
      role="img"
      aria-label={`Docker build canvas for ${preset.imageTag}`}
    >
      <SvgArrowDefs />

      {/* LEFT: Build Context Folder */}
      <GroupRegion
        x={12}
        y={14}
        width={266}
        height={428}
        title="Build context"
        subtitle=".dockerignore"
        stroke="var(--ch-01)"
        titleColor="var(--ch-01)"
        fill="var(--surface)"
        fillOpacity={0.32}
      />

      <WhaleFreeIcon kind="folder" x={28} y={48} color="var(--ch-01)" size={18} />
      <text
        x={52}
        y={62}
        fill="var(--foreground)"
        fontSize="15.5"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        Sent to daemon
      </text>

      {preset.contextKept.map((file, idx) => {
        const fy = 80 + idx * 36;
        const isHighlightedCopy =
          isCopy &&
          activeStep.addedPaths.some((p) => {
            const base = p.split('/').pop();
            return base && file.includes(base);
          });
        return (
          <g key={file}>
            <SketchBox
              x={26}
              y={fy}
              width={238}
              height={28}
              radius={8}
              fill={isHighlightedCopy ? 'var(--brand-subtle)' : 'var(--surface-elevated)'}
              stroke={isHighlightedCopy ? 'var(--brand)' : 'var(--foreground)'}
              strokeWidth={isHighlightedCopy ? 2.2 : 1.4}
              seedKey={`ctx-kept-${file}`}
            />
            <text
              x={36}
              y={fy + 19}
              fill="var(--foreground)"
              fontSize="12.5"
              fontFamily="var(--font-mono)"
            >
              {file.length > 27 ? `${file.slice(0, 25)}..` : file}
            </text>
          </g>
        );
      })}

      {/* Ignored files in Build Context (greyed out + struck through) */}
      <text
        x={28}
        y={254}
        fill="var(--muted-foreground)"
        fontSize="14.5"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        Skipped by .dockerignore
      </text>
      {preset.contextIgnored.map((ignored, idx) => {
        const iy = 268 + idx * 36;
        return (
          <g key={ignored} style={{ opacity: 0.44 }}>
            <SketchBox
              x={26}
              y={iy}
              width={238}
              height={28}
              radius={8}
              fill="var(--surface)"
              stroke="var(--muted-foreground)"
              strokeWidth={1.3}
              dashed
              dashArray="5 4"
              seedKey={`ctx-ign-${ignored}`}
            />
            <text
              x={36}
              y={iy + 18}
              fill="var(--muted-foreground)"
              fontSize="12"
              fontFamily="var(--font-mono)"
            >
              {ignored.length > 28 ? `${ignored.slice(0, 26)}..` : ignored}
            </text>
            <SketchLine
              x1={32}
              y1={iy + 14}
              x2={248}
              y2={iy + 14}
              stroke="var(--muted-foreground)"
              strokeWidth={1.3}
            />
          </g>
        );
      })}

      {/* CENTER: Execution Stage (Context Stream / COPY Chips / Ephemeral RUN Container / Config) */}
      <Arrow
        x1={282}
        y1={174}
        x2={336}
        y2={174}
        label={isContext ? 'tar stream' : isCopy ? 'COPY' : isFrom ? 'base' : 'input'}
        active={!isFrom}
        dashed={isFrom || isMeta}
        animatePacket={Boolean(isCopy || isContext || isPlaying)}
        color={isCopy ? 'var(--brand)' : 'var(--ch-02)'}
      />

      {/* Animated file chip flying during COPY / ADD */}
      {isCopy && !prefersReduced && (
        <motion.g
          key={`chip-${activeStep.id}`}
          initial={{ x: 0, opacity: 0.2 }}
          animate={{ x: [0, 120, 220], opacity: [0.3, 1, 0.25] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <SketchBox
            x={268}
            y={122}
            width={108}
            height={26}
            radius={8}
            fill="var(--brand-subtle)"
            stroke="var(--brand)"
            strokeWidth={1.8}
            seedKey="copy-chip"
          />
          <text
            x={322}
            y={139}
            textAnchor="middle"
            fill="var(--brand)"
            fontSize="12"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            {chipLabel.slice(0, 13)}
          </text>
        </motion.g>
      )}

      {isRun ? (
        <g>
          <Container
            x={340}
            y={104}
            width={200}
            height={138}
            title="Temp Build Container"
            subtitle={activeStep.instruction.replace(/^RUN\s+/, '').slice(0, 24)}
            writableLabel="short-lived RUN"
            active
          />
          <Label
            fromX={440}
            fromY={242}
            toX={440}
            toY={302}
            title={activeStep.diffBadge ?? activeStep.sizeLabel}
            subtitle="Committed then container removed"
            align="center"
            color="var(--brand)"
          />
        </g>
      ) : (
        <g>
          <Layer
            x={340}
            y={124}
            width={200}
            height={98}
            label={
              isContext
                ? 'BuildKit Daemon'
                : isFrom
                  ? 'Base Image Cache'
                  : isCopy
                    ? `Copy -> ${chipLabel.slice(0, 13)}`
                    : isMeta
                      ? 'Image Metadata'
                      : 'Build Step'
            }
            sublabel={
              isMeta
                ? '0 B config update'
                : activeStep.instruction.slice(0, 24)
            }
            fill={
              isCopy
                ? 'var(--brand-subtle)'
                : isMeta
                  ? 'var(--surface-elevated)'
                  : 'var(--ch-02-subtle)'
            }
            stroke={isCopy ? 'var(--brand)' : isMeta ? 'var(--muted-foreground)' : 'var(--ch-02)'}
            accent={isCopy ? 'var(--brand)' : 'var(--ch-02)'}
            dashed={isMeta}
            icon={isCopy ? 'package' : isFrom ? 'registry' : isMeta ? 'layers' : 'cpu'}
            active
          />
          <Label
            fromX={440}
            fromY={224}
            toX={440}
            toY={288}
            title={`${cacheTag}`}
            subtitle={
              isMeta
                ? 'Metadata entries add 0 B'
                : cacheTag === 'CACHE HIT'
                  ? 'Reused from local cache'
                  : 'Executed & hashed'
            }
            align="center"
            color={cacheTag === 'CACHE HIT' ? 'var(--success)' : 'var(--warning)'}
          />
        </g>
      )}

      <Arrow
        x1={542}
        y1={174}
        x2={586}
        y2={174}
        label={activeStep.createsLayer ? 'commit' : 'tag'}
        active
        animatePacket={Boolean(isPlaying || isCopy || isRun)}
        color={cacheTag === 'CACHE HIT' ? 'var(--success)' : 'var(--brand)'}
      />

      {/* RIGHT: Image Stack (Top to Bottom, matching ImageLayersCowSvg style) */}
      <GroupRegion
        x={590}
        y={14}
        width={378}
        height={428}
        title={isBuildFinished ? `Tagged: ${preset.imageTag}` : 'Image layer stack'}
        subtitle={`Total ${preset.totalSize}`}
        stroke={isBuildFinished ? 'var(--success)' : 'var(--ch-03)'}
        titleColor={isBuildFinished ? 'var(--success)' : 'var(--ch-03)'}
        fill="var(--surface)"
        fillOpacity={0.28}
      />

      {visibleLayers.length === 0 ? (
        <text
          x={779}
          y={224}
          textAnchor="middle"
          fill="var(--muted-foreground)"
          fontSize="16"
          fontFamily="var(--font-diagram)"
        >
          Context filtered. Next: FROM loads base layer.
        </text>
      ) : (
        <g>
          {[...visibleLayers].reverse().map((layer, idx) => {
            const rowH = visibleLayers.length >= 5 ? 50 : 54;
            const rowGap = visibleLayers.length >= 5 ? 8 : 10;
            const ly = 54 + idx * (rowH + rowGap);
            const layerStepIdx = steps.findIndex((s) => s.id === layer.id);
            const isNewest = layerStepIdx === stepIdx;
            const badge = getCacheLabel(layer, simulateCodeEdit, noCache);
            const isMetaRow = layer.sizeLabel.includes('0 B');
            const displaySize = isMetaRow ? '0 B' : layer.sizeLabel;
            const subText = layer.diffBadge
              ? `${layer.diffBadge} · ${badge}`
              : `${badge} · ${layer.layerId.slice(0, 14)}`;

            return (
              <Layer
                key={layer.id}
                x={608}
                y={ly}
                width={342}
                height={rowH}
                label={
                  layer.instruction.length > 26
                    ? `${layer.instruction.slice(0, 24)}..`
                    : layer.instruction
                }
                sublabel={subText}
                sizeLabel={displaySize}
                fill={
                  isMetaRow
                    ? 'var(--surface-elevated)'
                    : isNewest
                      ? 'var(--brand-subtle)'
                      : badge === 'CACHE HIT'
                        ? 'var(--success-subtle)'
                        : 'var(--ch-03-subtle)'
                }
                stroke={
                  isMetaRow
                    ? 'var(--muted-foreground)'
                    : isNewest
                      ? 'var(--brand)'
                      : badge === 'CACHE HIT'
                        ? 'var(--success)'
                        : 'var(--ch-03)'
                }
                accent={
                  isMetaRow
                    ? 'var(--muted-foreground)'
                    : badge === 'CACHE HIT'
                      ? 'var(--success)'
                      : 'var(--brand)'
                }
                dashed={isMetaRow}
                locked={!isMetaRow}
                active={isNewest}
                onClick={() => onSelectStep(layerStepIdx)}
              />
            );
          })}
        </g>
      )}
    </svg>
  );
}
