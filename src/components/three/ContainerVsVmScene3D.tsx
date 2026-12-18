import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls, RoundedBox } from '@react-three/drei';
import { useThemeStore } from '@/stores/useThemeStore';

type FocusSide = 'vm' | 'container';

export function ContainerVsVmScene3D() {
  const isDark = useThemeStore((s) => s.theme === 'dark');
  const [focus, setFocus] = useState<FocusSide>('container');

  const hardwareColor = isDark ? '#292524' : '#e7e5e4';
  const vmBaseColor = isDark ? '#78350f' : '#fef3c7';
  const guestOsColor = isDark ? '#991b1b' : '#fee2e2';
  const containerEngineColor = isDark ? '#1e3a8a' : '#dbeafe';
  const appColor = isDark ? '#065f46' : '#d1fae5';

  return (
    <div className="space-y-3 rounded-3xl bg-surface/75 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-mono text-xs font-semibold text-brand">
            3D Architecture Comparison: Virtual Machines vs Containers
          </p>
          <p className="text-xs text-muted-foreground">
            Compare full Guest OS slabs on the left against lightweight containers sharing one host kernel on the right.
          </p>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setFocus('vm')}
            className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              focus === 'vm'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground hover:text-foreground'
            }`}
          >
            Virtual Machines (Left)
          </button>
          <button
            type="button"
            onClick={() => setFocus('container')}
            className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              focus === 'container'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground hover:text-foreground'
            }`}
          >
            Containers (Right)
          </button>
        </div>
      </div>

      <div className="h-[340px] w-full overflow-hidden rounded-2xl bg-background/80">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 2.5, 6.8], fov: 40 }}
          gl={{ antialias: true, powerPreference: 'low-power' }}
        >
          <ambientLight intensity={isDark ? 0.78 : 0.95} />
          <directionalLight position={[6, 8, 6]} intensity={1.1} />
          <directionalLight position={[-5, 3, -4]} intensity={0.45} />

          {/* LEFT TOWER: VIRTUAL MACHINES */}
          <group position={[-2.15, -0.7, 0]} onClick={() => setFocus('vm')}>
            <RoundedBox args={[2.7, 0.36, 2.0]} radius={0.05} position={[0, -0.5, 0]}>
              <meshStandardMaterial color={hardwareColor} />
            </RoundedBox>
            <RoundedBox args={[2.7, 0.34, 2.0]} radius={0.05} position={[0, -0.08, 0]}>
              <meshStandardMaterial color={focus === 'vm' ? '#c2410c' : vmBaseColor} />
              <Html position={[0, 0, 1.08]} center style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}>
                <span className="rounded bg-background/90 px-2 py-0.5 font-mono text-xs font-semibold text-foreground shadow-xs">
                  Hypervisor + Guest OSes
                </span>
              </Html>
            </RoundedBox>
            {/* Two Heavy Guest OS + App Towers */}
            {[-0.68, 0.68].map((xOffset, idx) => (
              <group key={idx} position={[xOffset, 0, 0]}>
                <RoundedBox args={[1.15, 0.95, 1.6]} radius={0.06} position={[0, 0.66, 0]}>
                  <meshStandardMaterial color={guestOsColor} />
                </RoundedBox>
                <RoundedBox args={[1.0, 0.45, 1.4]} radius={0.05} position={[0, 1.44, 0]}>
                  <meshStandardMaterial color={appColor} />
                </RoundedBox>
              </group>
            ))}
          </group>

          {/* RIGHT TOWER: DOCKER CONTAINERS */}
          <group position={[2.15, -0.7, 0]} onClick={() => setFocus('container')}>
            <RoundedBox args={[2.8, 0.36, 2.0]} radius={0.05} position={[0, -0.5, 0]}>
              <meshStandardMaterial color={hardwareColor} />
            </RoundedBox>
            <RoundedBox args={[2.8, 0.24, 2.0]} radius={0.05} position={[0, -0.14, 0]}>
              <meshStandardMaterial color={focus === 'container' ? '#c2410c' : containerEngineColor} />
              <Html position={[0, 0, 1.08]} center style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}>
                <span className="rounded bg-background/90 px-2 py-0.5 font-mono text-xs font-semibold text-foreground shadow-xs">
                  Shared Host Kernel
                </span>
              </Html>
            </RoundedBox>
            <RoundedBox args={[2.8, 0.14, 2.0]} radius={0.04} position={[0, 0.08, 0]}>
              <meshStandardMaterial color={vmBaseColor} />
            </RoundedBox>
            {/* Three Compact Containers Sharing Host Kernel */}
            {[-0.88, 0, 0.88].map((xOffset, idx) => (
              <RoundedBox key={idx} args={[0.76, 0.62, 1.45]} radius={0.06} position={[xOffset, 0.56, 0]}>
                <meshStandardMaterial color={appColor} />
              </RoundedBox>
            ))}
          </group>

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 5}
            maxPolarAngle={Math.PI / 2}
          />
        </Canvas>
      </div>

      <div className="rounded-2xl bg-background/90 p-4 text-sm text-foreground">
        {focus === 'vm' ? (
          <p>
            <strong>Virtual Machines (Left):</strong> Each VM boots a complete Guest OS (gigabytes of
            disk + kernel boot time ~15 to 60s) on top of the Hypervisor before running its app.
          </p>
        ) : (
          <p>
            <strong>Docker Containers (Right):</strong> Containers share the already-running Host
            Linux Kernel through namespaces and cgroups, booting isolated apps in milliseconds.
          </p>
        )}
      </div>
    </div>
  );
}
