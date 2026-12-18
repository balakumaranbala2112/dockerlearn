import { motion, useReducedMotion } from 'framer-motion';
import {
  Arrow,
  CylinderNode,
  GroupRegion,
  Label,
  Layer,
  SvgArrowDefs,
} from '@/components/illustrations/primitives';
import { SketchBox } from '@/components/illustrations/roughEngine';
import { useIsCompactDiagram } from '@/components/illustrations/useIllustrationLayout';

export type VolumeWriteTarget = 'volume' | 'bind' | 'tmpfs' | 'none';

export interface ActiveFileTransfer {
  seq: number;
  target: 'volume' | 'bind' | 'tmpfs';
  direction: 'to-host' | 'to-container';
  filename: string;
}

export interface VolumeSceneCanvasProps {
  containerRunning: boolean;
  containerState?: 'running' | 'stopped' | 'removed';
  containerName: string;
  volumeName: string;
  volumeFiles: string[];
  bindFiles: string[];
  tmpfsFiles: string[];
  activeTarget: VolumeWriteTarget;
  transfer: ActiveFileTransfer | null;
}

function summarizeFiles(files: string[], fallbackEmpty: string): string {
  if (files.length === 0) return fallbackEmpty;
  const shown = files.slice(-3).join(', ');
  return shown.length > 40 ? `${shown.slice(0, 38)}..` : shown;
}

export function VolumeSceneCanvas({
  containerRunning,
  containerState,
  containerName,
  volumeName,
  volumeFiles,
  bindFiles,
  tmpfsFiles,
  activeTarget,
  transfer,
}: VolumeSceneCanvasProps) {
  const isCompact = useIsCompactDiagram();
  const prefersReduced = useReducedMotion();

  if (isCompact) {
    return (
      <svg
        viewBox="0 0 360 760"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Docker host storage architecture showing named volume, two-way bind mount, and memory-only tmpfs"
      >
        <SvgArrowDefs />

        <GroupRegion
          x={10}
          y={10}
          width={340}
          height={740}
          title="Docker host"
          subtitle="Storage & RAM"
          stroke="var(--muted-foreground)"
          fill="var(--surface)"
          fillOpacity={0.3}
        />

        {/* Container Mount Points */}
        {containerRunning ? (
          <GroupRegion
            x={22}
            y={50}
            width={316}
            height={210}
            title={`Container: ${containerName}`}
            subtitle="Running"
            stroke="var(--brand)"
            titleColor="var(--brand)"
            fill="var(--surface-elevated)"
            fillOpacity={0.55}
          />
        ) : (
          <GroupRegion
            x={22}
            y={50}
            width={316}
            height={210}
            title={`Container: ${containerName} (${containerState === 'stopped' ? 'Stopped' : 'Removed'})`}
            stroke="var(--danger)"
            titleColor="var(--danger)"
            fill="none"
            dashed
          />
        )}

        {containerRunning ? (
          <g>
            <Layer
              x={34}
              y={86}
              width={292}
              height={48}
              label="/var/lib/postgresql/data"
              sublabel={`${volumeFiles.length} file${volumeFiles.length === 1 ? '' : 's'} (volume)`}
              fill="var(--ch-06-subtle)"
              stroke="var(--ch-06)"
              accent="var(--ch-06)"
              active={activeTarget === 'volume'}
            />
            <Layer
              x={34}
              y={142}
              width={292}
              height={48}
              label="/app/src"
              sublabel={`${bindFiles.length} file${bindFiles.length === 1 ? '' : 's'} (bind)`}
              fill="var(--ch-02-subtle)"
              stroke="var(--ch-02)"
              accent="var(--ch-02)"
              active={activeTarget === 'bind'}
            />
            <Layer
              x={34}
              y={198}
              width={292}
              height={48}
              label="/run/secrets"
              sublabel={`${tmpfsFiles.length} file${tmpfsFiles.length === 1 ? '' : 's'} (tmpfs)`}
              fill="var(--ch-04-subtle)"
              stroke="var(--ch-04)"
              accent="var(--ch-04)"
              dashed
              active={activeTarget === 'tmpfs'}
            />
          </g>
        ) : (
          <text
            x={180}
            y={162}
            textAnchor="middle"
            fill="var(--danger)"
            fontSize="15"
            fontFamily="var(--font-diagram)"
          >
            Container gone. Named volume &amp; bind keep data!
          </text>
        )}

        <Arrow
          x1={180}
          y1={264}
          x2={180}
          y2={316}
          label="host mounts"
          active={containerRunning}
          animatePacket={containerRunning && activeTarget !== 'none'}
          color="var(--ch-06)"
        />

        {/* Host Side: Named Volume, Bind Mount, tmpfs */}
        <CylinderNode
          x={22}
          y={322}
          width={316}
          height={110}
          title={`Named Volume: ${volumeName}`}
          subtitle={summarizeFiles(volumeFiles, '(empty volume)')}
          fill="var(--ch-06-subtle)"
          stroke="var(--ch-06)"
          accent="var(--ch-06)"
          active={activeTarget === 'volume' || !containerRunning}
        />

        <Layer
          x={22}
          y={452}
          width={316}
          height={110}
          label="Bind Mount: ./src (Two-way)"
          sublabel={summarizeFiles(bindFiles, '(empty host dir)')}
          sizeLabel="host dir"
          fill="var(--ch-02-subtle)"
          stroke="var(--ch-02)"
          accent="var(--ch-02)"
          icon="folder"
          active={activeTarget === 'bind' || !containerRunning}
        />

        <Layer
          x={22}
          y={584}
          width={316}
          height={110}
          label={containerRunning ? 'tmpfs (Host RAM only)' : 'tmpfs RAM (Wiped on stop)'}
          sublabel={containerRunning ? summarizeFiles(tmpfsFiles, '(empty RAM)') : '0 bytes kept'}
          sizeLabel="RAM"
          fill={containerRunning ? 'var(--ch-04-subtle)' : 'var(--surface-elevated)'}
          stroke={containerRunning ? 'var(--ch-04)' : 'var(--danger)'}
          accent="var(--ch-04)"
          dashed
          icon="cpu"
          dimmed={!containerRunning}
          active={containerRunning && activeTarget === 'tmpfs'}
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 980 492"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Docker host showing Container mounts mapped to Named Volume, two-way Bind Mount, and volatile tmpfs RAM"
    >
      <SvgArrowDefs />

      {/* Outer Host Region */}
      <GroupRegion
        x={12}
        y={10}
        width={956}
        height={470}
        title="Docker host"
        subtitle="Storage engine & RAM"
        stroke="var(--muted-foreground)"
        fill="var(--surface)"
        fillOpacity={0.26}
      />

      {/* LEFT INSIDE HOST: Running (or Removed) Container Box */}
      {containerRunning ? (
        <GroupRegion
          x={30}
          y={50}
          width={334}
          height={408}
          title={`Container: ${containerName}`}
          subtitle="Running (PID 1)"
          stroke="var(--brand)"
          titleColor="var(--brand)"
          fill="var(--surface-elevated)"
          fillOpacity={0.55}
        />
      ) : (
        <GroupRegion
          x={30}
          y={50}
          width={334}
          height={408}
          title={`Container: ${containerName} (${containerState === 'stopped' ? 'Stopped' : 'Removed'})`}
          subtitle={containerState === 'stopped' ? 'docker stop ran (Exited)' : 'docker rm ran'}
          stroke="var(--danger)"
          titleColor="var(--danger)"
          fill="none"
          dashed
        />
      )}

      {containerRunning ? (
        <g>
          {/* Container mount target 1: Volume */}
          <Layer
            x={46}
            y={94}
            width={302}
            height={88}
            label="/var/lib/postgresql/data"
            sublabel={summarizeFiles(volumeFiles, '(no files yet)')}
            sizeLabel="vol"
            fill="var(--ch-06-subtle)"
            stroke="var(--ch-06)"
            accent="var(--ch-06)"
            icon="volume"
            active={activeTarget === 'volume'}
          />

          {/* Container mount target 2: Bind Mount */}
          <Layer
            x={46}
            y={210}
            width={302}
            height={88}
            label="/app/src"
            sublabel={summarizeFiles(bindFiles, '(no files yet)')}
            sizeLabel="bind"
            fill="var(--ch-02-subtle)"
            stroke="var(--ch-02)"
            accent="var(--ch-02)"
            icon="folder"
            active={activeTarget === 'bind'}
          />

          {/* Container mount target 3: tmpfs */}
          <Layer
            x={46}
            y={326}
            width={302}
            height={88}
            label="/run/secrets"
            sublabel={summarizeFiles(tmpfsFiles, '(no files yet)')}
            sizeLabel="tmpfs"
            fill="var(--ch-04-subtle)"
            stroke="var(--ch-04)"
            accent="var(--ch-04)"
            dashed
            icon="cpu"
            active={activeTarget === 'tmpfs'}
          />
        </g>
      ) : (
        <g>
          <Label
            fromX={197}
            fromY={220}
            toX={197}
            toY={248}
            title="Container box & writable lid gone"
            subtitle="Run docker run to re-mount saved data"
            align="center"
            color="var(--danger)"
          />
        </g>
      )}

      {/* CENTER MOUNT ARROWS (Container <-> Host) */}
      <Arrow
        x1={366}
        y1={138}
        x2={514}
        y2={122}
        label={`-v ${volumeName}`}
        active={containerRunning}
        dashed={!containerRunning}
        animatePacket={containerRunning && activeTarget === 'volume'}
        color="var(--ch-06)"
      />
      <Arrow
        x1={366}
        y1={254}
        x2={514}
        y2={254}
        label="-v ./src:/app/src"
        active={containerRunning}
        dashed={!containerRunning}
        bidirectional
        animatePacket={containerRunning && activeTarget === 'bind'}
        color="var(--ch-02)"
      />
      <Arrow
        x1={366}
        y1={370}
        x2={514}
        y2={384}
        label="--tmpfs /run/secrets"
        active={containerRunning}
        dashed
        animatePacket={containerRunning && activeTarget === 'tmpfs'}
        color="var(--ch-04)"
      />

      {/* Animated File Save Chip travelling cleanly inside the mount channel */}
      {transfer && !prefersReduced && containerRunning && (
        <motion.g
          key={`file-xfer-${transfer.seq}`}
          initial={{
            x: transfer.direction === 'to-host' ? 0 : 36,
            opacity: 1,
          }}
          animate={{
            x: transfer.direction === 'to-host' ? [0, 36] : [36, 0],
            opacity: 1,
          }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        >
          <SketchBox
            x={372}
            y={
              transfer.target === 'volume'
                ? 142
                : transfer.target === 'bind'
                  ? 264
                  : 390
            }
            width={106}
            height={26}
            radius={8}
            fill="var(--foreground)"
            stroke={
              transfer.target === 'volume'
                ? 'var(--ch-06)'
                : transfer.target === 'bind'
                  ? 'var(--ch-02)'
                  : 'var(--ch-04)'
            }
            strokeWidth={1.6}
            seedKey={`xfer-pill-${transfer.target}`}
          />
          <text
            x={425}
            y={
              transfer.target === 'volume'
                ? 159
                : transfer.target === 'bind'
                  ? 281
                  : 407
            }
            textAnchor="middle"
            fill="var(--background)"
            fontSize="12.5"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            {transfer.filename.slice(0, 12)}
          </text>
        </motion.g>
      )}

      {/* RIGHT INSIDE HOST: 3 Storage Backends */}
      {/* 1. Named Volume (Cylinder Drum, survives docker rm) */}
      <GroupRegion
        x={518}
        y={50}
        width={432}
        height={136}
        title="1. Named Volume (Docker-managed)"
        subtitle="Survives docker rm"
        stroke="var(--ch-06)"
        titleColor="var(--ch-06)"
        fill="var(--surface-elevated)"
        fillOpacity={0.45}
      />
      <CylinderNode
        x={534}
        y={92}
        width={400}
        height={80}
        title={`/var/lib/docker/volumes/${volumeName}/_data`}
        subtitle={summarizeFiles(volumeFiles, '(empty volume)')}
        fill="var(--ch-06-subtle)"
        stroke="var(--ch-06)"
        accent="var(--ch-06)"
        active={activeTarget === 'volume' || !containerRunning}
      />

      {/* 2. Bind Mount (Host folder two-way sync) */}
      <GroupRegion
        x={518}
        y={198}
        width={432}
        height={122}
        title="2. Bind Mount (Two-way host folder)"
        subtitle="Host & container sync"
        stroke="var(--ch-02)"
        titleColor="var(--ch-02)"
        fill="var(--surface-elevated)"
        fillOpacity={0.45}
      />
      <Layer
        x={534}
        y={236}
        width={400}
        height={70}
        label="Host Folder: ./src"
        sublabel={summarizeFiles(bindFiles, '(empty host folder)')}
        sizeLabel="2-way"
        fill="var(--ch-02-subtle)"
        stroke="var(--ch-02)"
        accent="var(--ch-02)"
        icon="folder"
        active={activeTarget === 'bind' || !containerRunning}
      />

      {/* 3. tmpfs Mount (Memory only, gone on stop/rm) */}
      <GroupRegion
        x={518}
        y={334}
        width={432}
        height={124}
        title="3. tmpfs Mount (Host RAM only)"
        subtitle={containerRunning ? 'Never touches disk' : 'Gone on stop'}
        stroke={containerRunning ? 'var(--ch-04)' : 'var(--danger)'}
        titleColor={containerRunning ? 'var(--ch-04)' : 'var(--danger)'}
        fill="var(--surface-elevated)"
        fillOpacity={0.35}
        dashed
      />
      <Layer
        x={534}
        y={374}
        width={400}
        height={70}
        label={containerRunning ? 'Volatile Kernel Memory' : 'RAM Released (0 bytes retained)'}
        sublabel={
          containerRunning
            ? summarizeFiles(tmpfsFiles, '(empty RAM)')
            : 'Gone when container stopped'
        }
        sizeLabel="RAM"
        fill={containerRunning ? 'var(--ch-04-subtle)' : 'var(--surface)'}
        stroke={containerRunning ? 'var(--ch-04)' : 'var(--danger)'}
        accent="var(--ch-04)"
        dashed
        dimmed={!containerRunning}
        icon="cpu"
        active={containerRunning && activeTarget === 'tmpfs'}
      />
    </svg>
  );
}
