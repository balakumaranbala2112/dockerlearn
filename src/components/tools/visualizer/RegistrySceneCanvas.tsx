import { motion, useReducedMotion } from 'framer-motion';
import {
  Arrow,
  GroupRegion,
  Label,
  Layer,
  SvgArrowDefs,
} from '@/components/illustrations/primitives';
import { SketchBox } from '@/components/illustrations/roughEngine';
import { useIsCompactDiagram } from '@/components/illustrations/useIllustrationLayout';

export interface SimImageLayer {
  id: string;
  digest: string;
  label: string;
  sizeLabel: string;
  sizeMb: number;
  accent: string;
  fill: string;
}

export type LayerTransferStatus = 'idle' | 'uploaded' | 'skipped' | 'pulled';

export interface RegistrySceneCanvasProps {
  localLayers: SimImageLayer[];
  registryBlobs: SimImageLayer[];
  localTags: string[];
  registryTags: { tag: string; manifest: string }[];
  layerStatuses: Record<string, LayerTransferStatus>;
  transferDirection: 'idle' | 'push' | 'pull' | 'tag-only';
  transferSeq: number;
}

export function RegistrySceneCanvas({
  localLayers,
  registryBlobs,
  localTags,
  registryTags,
  layerStatuses,
  transferDirection,
  transferSeq,
}: RegistrySceneCanvasProps) {
  const isCompact = useIsCompactDiagram();
  const prefersReduced = useReducedMotion();

  const statusLabel = (id: string): { text: string; color: string } => {
    const st = layerStatuses[id] ?? 'idle';
    if (st === 'uploaded') return { text: 'Uploaded', color: 'var(--brand)' };
    if (st === 'skipped') return { text: 'Exists (skipped!)', color: 'var(--success)' };
    if (st === 'pulled') return { text: 'Pulled', color: 'var(--ch-02)' };
    return { text: 'Local only', color: 'var(--muted-foreground)' };
  };

  if (isCompact) {
    return (
      <svg
        viewBox="0 0 360 760"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Docker Registry push and pull workflow showing shared base layers uploaded once and tag manifest pointers"
      >
        <SvgArrowDefs />

        {/* Top: Local Docker Daemon */}
        <GroupRegion
          x={14}
          y={12}
          width={332}
          height={296}
          title="Local Docker Daemon"
          subtitle={localTags.length > 0 ? localTags.join(', ') : 'cache empty'}
          stroke="var(--brand)"
          titleColor="var(--brand)"
          fill="var(--surface)"
          fillOpacity={0.35}
        />

        {localLayers.length === 0 ? (
          <Label
            fromX={180}
            fromY={140}
            toX={180}
            toY={168}
            title="Local image cache cleared"
            subtitle="Run docker pull acme/api:1.1"
            align="center"
            color="var(--muted-foreground)"
          />
        ) : (
          [...localLayers].reverse().map((layer, idx) => (
            <Layer
              key={`mob-local-${layer.id}`}
              x={28}
              y={58 + idx * 78}
              width={304}
              height={66}
              label={layer.label}
              sublabel={`${layer.digest} | ${statusLabel(layer.id).text}`}
              sizeLabel={layer.sizeLabel}
              fill={layer.fill}
              stroke={layer.accent}
              accent={layer.accent}
              icon="lock"
            />
          ))
        )}

        {/* Middle transfer arrow */}
        <Arrow
          x1={180}
          y1={314}
          x2={180}
          y2={376}
          label={
            transferDirection === 'pull'
              ? 'pull (missing only)'
              : transferDirection === 'tag-only'
                ? 'tag alias (1 KB)'
                : 'push (skip shared)'
          }
          active={transferDirection !== 'idle'}
          animatePacket={!prefersReduced && transferDirection !== 'idle'}
          color={transferDirection === 'pull' ? 'var(--ch-02)' : 'var(--brand)'}
        />

        {/* Bottom: OCI Registry */}
        <GroupRegion
          x={14}
          y={382}
          width={332}
          height={364}
          title="Registry (hub.docker.com)"
          subtitle="Shared blob store"
          stroke="var(--ch-02)"
          titleColor="var(--ch-02)"
          fill="var(--surface-elevated)"
          fillOpacity={0.45}
        />

        <Layer
          x={28}
          y={424}
          width={304}
          height={64}
          label="Tag Manifests (1 KB)"
          sublabel={
            registryTags.length > 0
              ? registryTags.map((t) => `${t.tag}->${t.manifest}`).join(' | ')
              : 'No tags pushed yet'
          }
          fill="var(--surface)"
          stroke="var(--ch-02)"
          accent="var(--ch-02)"
          icon="branch"
        />

        {[...registryBlobs].reverse().slice(0, 3).map((blob, idx) => (
          <Layer
            key={`mob-reg-${blob.id}`}
            x={28}
            y={502 + idx * 78}
            width={304}
            height={66}
            label={blob.label}
            sublabel={`${blob.digest} (stored once)`}
            sizeLabel={blob.sizeLabel}
            fill={blob.fill}
            stroke={blob.accent}
            accent={blob.accent}
            icon="lock"
          />
        ))}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 980 492"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Docker push and pull registry architecture showing local layers, skipped shared layers, and registry tag manifests"
    >
      <SvgArrowDefs />

      {/* LEFT ZONE: Local Docker Daemon */}
      <GroupRegion
        x={14}
        y={16}
        width={368}
        height={460}
        title="Local Docker Daemon"
        subtitle={localTags.length > 0 ? `${localTags.length} tag(s)` : 'Empty cache'}
        stroke="var(--brand)"
        titleColor="var(--brand)"
        fill="var(--surface)"
        fillOpacity={0.35}
      />

      {/* Local Tags Summary Box */}
      <Layer
        x={30}
        y={62}
        width={336}
        height={64}
        label="Local Image Tags"
        sublabel={localTags.length > 0 ? localTags.join(', ') : '(cleared from local disk)'}
        sizeLabel="tags"
        fill="var(--surface-elevated)"
        stroke="var(--brand)"
        accent="var(--brand)"
        icon="layers"
      />

      {localLayers.length === 0 ? (
        <Label
          fromX={198}
          fromY={260}
          toX={198}
          toY={290}
          title="Local disk layers cleared"
          subtitle="Run docker pull acme/api:1.1 to download"
          align="center"
          color="var(--muted-foreground)"
        />
      ) : (
        [...localLayers].reverse().map((layer, idx) => {
          const yPos = 152 + idx * 102;
          return (
            <Layer
              key={`local-${layer.id}`}
              x={30}
              y={yPos}
              width={336}
              height={84}
              label={layer.label}
              sublabel={`${layer.digest} (read-only)`}
              sizeLabel={layer.sizeLabel}
              fill={layer.fill}
              stroke={layer.accent}
              accent={layer.accent}
              icon="lock"
              active={layerStatuses[layer.id] === 'uploaded' || layerStatuses[layer.id] === 'pulled'}
            />
          );
        })
      )}

      {/* CENTER TRANSFER LANE */}
      <GroupRegion
        x={396}
        y={16}
        width={188}
        height={460}
        title="Wire"
        subtitle={
          transferDirection === 'push'
            ? 'docker push'
            : transferDirection === 'pull'
              ? 'docker pull'
              : transferDirection === 'tag-only'
                ? 'manifest'
                : 'ready'
        }
        stroke="var(--muted-foreground)"
        fill="var(--surface-elevated)"
        fillOpacity={0.22}
        dashed
      />

      {/* Top Tag Manifest transfer arrow */}
      <Arrow
        x1={transferDirection === 'pull' ? 582 : 384}
        y1={94}
        x2={transferDirection === 'pull' ? 384 : 582}
        y2={94}
        label={
          transferDirection === 'tag-only'
            ? 'alias 1 KB'
            : transferDirection === 'pull'
              ? 'pull manifest'
              : 'manifest'
        }
        active={transferDirection !== 'idle'}
        animatePacket={!prefersReduced && transferDirection === 'tag-only'}
        color="var(--brand)"
      />

      {/* Per-layer wire arrows & deduplication badges */}
      {[...localLayers].reverse().map((layer, idx) => {
        const yMid = 194 + idx * 102;
        const st = layerStatuses[layer.id] ?? 'idle';
        const isSkipped = st === 'skipped';
        const isPull = st === 'pulled' || transferDirection === 'pull';
        const arrowColor = isSkipped
          ? 'var(--success)'
          : isPull
            ? 'var(--ch-02)'
            : st === 'uploaded'
              ? 'var(--brand)'
              : 'var(--muted-foreground)';

        return (
          <g key={`wire-${layer.id}`}>
            <Arrow
              x1={isPull ? 582 : 384}
              y1={yMid}
              x2={isPull ? 384 : 582}
              y2={yMid}
              label={
                isSkipped
                  ? 'Layer exists!'
                  : st === 'uploaded'
                    ? `Push ${layer.sizeLabel}`
                    : st === 'pulled'
                      ? `Pull ${layer.sizeLabel}`
                      : layer.sizeLabel
              }
              active={st === 'uploaded' || st === 'pulled'}
              dashed={isSkipped || st === 'idle'}
              animatePacket={!prefersReduced && (st === 'uploaded' || st === 'pulled')}
              color={arrowColor}
            />
            {isSkipped && (
              <g>
                <SketchBox
                  x={414}
                  y={yMid + 14}
                  width={152}
                  height={24}
                  radius={7}
                  fill="var(--success-subtle)"
                  stroke="var(--success)"
                  strokeWidth={1.3}
                  seedKey={`skip-${layer.id}`}
                />
                <text
                  x={490}
                  y={yMid + 30}
                  textAnchor="middle"
                  fill="var(--success)"
                  fontSize="12.5"
                  fontWeight="700"
                  fontFamily="var(--font-diagram)"
                >
                  Skipped (uploaded once!)
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Animated packet chip for active transfers */}
      {transferDirection !== 'idle' && !prefersReduced && (
        <motion.circle
          key={`reg-pkt-${transferSeq}`}
          cy={transferDirection === 'tag-only' ? 94 : 194}
          r={6}
          fill={transferDirection === 'pull' ? 'var(--ch-02)' : 'var(--brand)'}
          initial={{ cx: transferDirection === 'pull' ? 574 : 392, opacity: 1 }}
          animate={{
            cx: transferDirection === 'pull' ? [574, 392] : [392, 574],
            opacity: [1, 1, 0.25],
          }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      )}

      {/* RIGHT ZONE: OCI Registry (Tag Manifests + Content-Addressable Blobs) */}
      <GroupRegion
        x={598}
        y={16}
        width={368}
        height={460}
        title="OCI Registry"
        subtitle="hub.docker.com (shared)"
        stroke="var(--ch-02)"
        titleColor="var(--ch-02)"
        fill="var(--surface-elevated)"
        fillOpacity={0.38}
      />

      {/* Registry Tag Pointers */}
      <Layer
        x={614}
        y={62}
        width={336}
        height={64}
        label="Tag Manifest Pointers (1 KB each)"
        sublabel={
          registryTags.length > 0
            ? registryTags.map((t) => `${t.tag}->${t.manifest}`).join(' | ')
            : 'Push acme/api:1.0 to create manifest'
        }
        sizeLabel="refs"
        fill="var(--surface)"
        stroke="var(--ch-02)"
        accent="var(--ch-02)"
        icon="branch"
        active={transferDirection === 'tag-only'}
      />

      {/* Registry Blob Store */}
      {registryBlobs.length === 0 ? (
        <Label
          fromX={782}
          fromY={260}
          toX={782}
          toY={290}
          title="Registry repository is empty"
          subtitle="Run docker push acme/api:1.0"
          align="center"
          color="var(--muted-foreground)"
        />
      ) : (
        [...registryBlobs].reverse().slice(0, 4).map((blob, idx) => {
          const isSmall4th = registryBlobs.length === 4;
          const rowH = isSmall4th ? 68 : 84;
          const rowGap = isSmall4th ? 78 : 102;
          const yPos = 148 + idx * rowGap;
          const isShared = blob.id === 'base' || blob.id === 'runtime';
          return (
            <Layer
              key={`reg-${blob.id}`}
              x={614}
              y={yPos}
              width={336}
              height={rowH}
              label={blob.label}
              sublabel={
                isShared && registryTags.length > 1
                  ? `${blob.digest} (shared by tags)`
                  : `${blob.digest} (stored blob)`
              }
              sizeLabel={blob.sizeLabel}
              fill={blob.fill}
              stroke={blob.accent}
              accent={blob.accent}
              icon="lock"
              active={layerStatuses[blob.id] === 'uploaded'}
            />
          );
        })
      )}
    </svg>
  );
}
