import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, RoundedBox } from '@react-three/drei';
import type * as THREE from 'three';
import { useThemeStore } from '@/stores/useThemeStore';

interface LayerSlabSpec {
  id: string;
  label: string;
  sublabel: string;
  yBase: number;
  height: number;
  width: number;
  colorLight: string;
  colorDark: string;
  isWritable?: boolean;
}

const SLABS: LayerSlabSpec[] = [
  {
    id: 'kernel',
    label: 'Host Linux Kernel',
    sublabel: 'Shared across all containers',
    yBase: -1.45,
    height: 0.36,
    width: 3.3,
    colorLight: '#e7e5e4',
    colorDark: '#292524',
  },
  {
    id: 'base',
    label: 'Layer 1: alpine:3.20 base',
    sublabel: '7.8 MB (read-only lock)',
    yBase: -0.78,
    height: 0.44,
    width: 2.75,
    colorLight: '#dbeafe',
    colorDark: '#1e3a8a',
  },
  {
    id: 'runtime',
    label: 'Layer 2: node:22 runtime',
    sublabel: '112 MB (cached & shared)',
    yBase: -0.14,
    height: 0.48,
    width: 2.75,
    colorLight: '#dcfce7',
    colorDark: '#14532d',
  },
  {
    id: 'app',
    label: 'Layer 3: app deps & dist',
    sublabel: '24 MB (immutable OCI image)',
    yBase: 0.52,
    height: 0.46,
    width: 2.75,
    colorLight: '#f3e8ff',
    colorDark: '#4c1d95',
  },
  {
    id: 'upper',
    label: 'Writable Container Layer',
    sublabel: 'Live app reads & Copy-on-Write writes',
    yBase: 1.28,
    height: 0.42,
    width: 2.55,
    colorLight: '#fed7aa',
    colorDark: '#9a3412',
    isWritable: true,
  },
];

function CrateAssembly({
  selectedId,
  onSelect,
  isDark,
}: {
  selectedId: string | null;
  onSelect: (id: string) => void;
  isDark: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.35) * 0.16;
    }
    if (lidRef.current) {
      lidRef.current.position.y = 1.28 + Math.sin(t * 1.4) * 0.05;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.05, 0]}>
      {SLABS.map((slab) => {
        const isSelected = selectedId === slab.id;
        const baseColor = isDark ? slab.colorDark : slab.colorLight;
        return (
          <RoundedBox
            key={slab.id}
            ref={slab.isWritable ? lidRef : undefined}
            args={[slab.width, slab.height, 2.05]}
            radius={0.07}
            smoothness={4}
            position={[0, slab.yBase, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(slab.id);
            }}
          >
            <meshStandardMaterial
              color={isSelected ? '#c2410c' : baseColor}
              roughness={0.42}
              metalness={0.08}
              transparent={slab.isWritable}
              opacity={slab.isWritable ? 0.92 : 1}
            />
            {isSelected && (
              <Html center distanceFactor={6.5} position={[0, 0, 1.15]}>
                <div className="pointer-events-none whitespace-nowrap rounded-xl bg-background/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-lg">
                  {slab.label}
                </div>
              </Html>
            )}
          </RoundedBox>
        );
      })}
    </group>
  );
}

export function HeroCrateScene3D() {
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';
  const [selectedId, setSelectedId] = useState<string>('upper');
  const activeSlab = SLABS.find((s) => s.id === selectedId) ?? SLABS[4];

  return (
    <div className="relative h-[370px] w-full overflow-hidden rounded-3xl bg-surface/65 sm:h-[420px]">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [4.2, 2.3, 4.8], fov: 38 }}
        gl={{ antialias: true, powerPreference: 'low-power' }}
        onPointerMissed={() => setSelectedId('upper')}
      >
        <ambientLight intensity={isDark ? 0.75 : 0.95} />
        <directionalLight position={[6, 8, 6]} intensity={isDark ? 1.15 : 1.0} />
        <directionalLight position={[-5, 3, -4]} intensity={0.45} />
        <CrateAssembly selectedId={selectedId} onSelect={setSelectedId} isDark={isDark} />
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>

      {/* Bottom floating readout */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-background/90 px-4 py-2.5 backdrop-blur-xs">
        <div className="min-w-0">
          <p className="truncate font-mono text-xs font-semibold text-brand">{activeSlab.label}</p>
          <p className="truncate text-xs text-muted-foreground">{activeSlab.sublabel}</p>
        </div>
        <span className="shrink-0 font-mono text-xs text-muted-foreground">
          Drag to orbit | Click slab
        </span>
      </div>
    </div>
  );
}
