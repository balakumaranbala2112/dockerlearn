import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls, RoundedBox } from '@react-three/drei';
import { useThemeStore } from '@/stores/useThemeStore';

interface LayerInfo {
  id: string;
  order: number;
  title: string;
  instruction: string;
  size: string;
  digest: string;
  readOnly: boolean;
  lightColor: string;
  darkColor: string;
}

const IMAGE_LAYERS: LayerInfo[] = [
  {
    id: 'l1',
    order: 0,
    title: 'Base OS Layer (alpine:3.20)',
    instruction: 'FROM node:22-alpine',
    size: '7.8 MB',
    digest: 'sha256:4bcff639...',
    readOnly: true,
    lightColor: '#dbeafe',
    darkColor: '#1e3a8a',
  },
  {
    id: 'l2',
    order: 1,
    title: 'Runtime Layer (Node 22 binary)',
    instruction: 'FROM node:22-alpine',
    size: '112 MB',
    digest: 'sha256:9f84b2c1...',
    readOnly: true,
    lightColor: '#dcfce7',
    darkColor: '#14532d',
  },
  {
    id: 'l3',
    order: 2,
    title: 'Dependencies Layer (node_modules)',
    instruction: 'COPY package*.json ./ && RUN npm ci',
    size: '26.4 MB',
    digest: 'sha256:c3d4e5f6...',
    readOnly: true,
    lightColor: '#fef3c7',
    darkColor: '#78350f',
  },
  {
    id: 'l4',
    order: 3,
    title: 'App Source Layer (dist/)',
    instruction: 'COPY --from=build /app/dist ./dist',
    size: '1.8 MB',
    digest: 'sha256:88a1c3f9...',
    readOnly: true,
    lightColor: '#f3e8ff',
    darkColor: '#4c1d95',
  },
  {
    id: 'upper',
    order: 4,
    title: 'Thin Writable Container Layer (upperdir)',
    instruction: 'Created at docker run (Copy-on-Write)',
    size: 'Read-Write',
    digest: 'Ephemeral overlay upperdir',
    readOnly: false,
    lightColor: '#fed7aa',
    darkColor: '#9a3412',
  },
];

export function ExplodedLayersScene3D() {
  const isDark = useThemeStore((s) => s.theme === 'dark');
  const [explodeGap, setExplodeGap] = useState(0.58);
  const [selectedId, setSelectedId] = useState<string>('upper');

  const selected = IMAGE_LAYERS.find((l) => l.id === selectedId) ?? IMAGE_LAYERS[4];

  return (
    <div className="space-y-3 rounded-3xl bg-surface/75 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="font-mono text-xs font-semibold text-brand">
            Exploded 3D Image Layers View
          </p>
          <p className="text-xs text-muted-foreground">
            Drag to orbit around the stack, adjust spacing, or click any slab to inspect it.
          </p>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-foreground">
          <span>Explode gap</span>
          <input
            type="range"
            min={0.34}
            max={0.95}
            step={0.05}
            value={explodeGap}
            onChange={(e) => setExplodeGap(Number(e.target.value))}
            className="accent-brand"
          />
        </label>
      </div>

      <div className="h-[340px] w-full overflow-hidden rounded-2xl bg-background/80">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [4.8, 2.8, 4.9], fov: 38 }}
          gl={{ antialias: true, powerPreference: 'low-power' }}
        >
          <ambientLight intensity={isDark ? 0.78 : 0.95} />
          <directionalLight position={[6, 8, 5]} intensity={1.1} />
          <directionalLight position={[-4, 4, -5]} intensity={0.4} />

          <group position={[0, -explodeGap * 1.9, 0]}>
            {IMAGE_LAYERS.map((layer) => {
              const isSelected = layer.id === selectedId;
              const yPos = layer.order * explodeGap;
              const baseColor = isDark ? layer.darkColor : layer.lightColor;
              return (
                <RoundedBox
                  key={layer.id}
                  args={[layer.readOnly ? 2.8 : 2.6, layer.readOnly ? 0.28 : 0.2, 2.1]}
                  radius={0.06}
                  smoothness={4}
                  position={[0, yPos, 0]}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(layer.id);
                  }}
                >
                  <meshStandardMaterial
                    color={isSelected ? '#c2410c' : baseColor}
                    roughness={0.4}
                    metalness={0.06}
                    transparent={!layer.readOnly}
                    opacity={layer.readOnly ? 1 : 0.88}
                  />
                  <Html
                    position={[1.55, 0, 0]}
                    center
                    style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}
                  >
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-xs font-semibold shadow-xs ${
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-background/90 text-foreground'
                      }`}
                    >
                      {layer.readOnly ? layer.title.split('(')[0].trim() : 'RW Lid (upperdir)'}
                    </span>
                  </Html>
                </RoundedBox>
              );
            })}
          </group>

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 5}
            maxPolarAngle={Math.PI / 2}
          />
        </Canvas>
      </div>

      {/* Layer readout strip + quick picker buttons */}
      <div className="flex flex-col gap-3 rounded-2xl bg-background/90 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-foreground">{selected.title}</span>
            <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-xs text-primary">
              {selected.size}
            </span>
            <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-muted-foreground">
              {selected.readOnly ? 'Immutable (read-only lock)' : 'Ephemeral Copy-on-Write'}
            </span>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            {selected.instruction} | {selected.digest}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {IMAGE_LAYERS.map((layer, idx) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => setSelectedId(layer.id)}
              className={`min-h-[34px] rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                selectedId === layer.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-surface text-muted-foreground hover:text-foreground'
              }`}
            >
              {layer.readOnly ? `L${idx + 1}` : 'RW Lid'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
