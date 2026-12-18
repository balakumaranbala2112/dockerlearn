# DockerLearn Diagram Design System (6-Style Geometric 2D Architecture)

DockerLearn uses a clean, beginner-readable **geometric 2D SVG diagram system** with zero handwritten/sketchy strokes and zero 3D dependencies. All diagrams share the warm paper (`#FBF9F5`) and dark surface (`#11100E`) color tokens in `src/styles/index.css`.

## 1. Diagram Typography

Diagram typography is scoped cleanly via CSS tokens so global website typography stays independent:

- `--font-diagram: "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif;` (component titles, region headings, interaction labels, captions)
- `--font-mono: "JetBrains Mono", ui-monospace, monospace;` (Docker commands, flags, IP addresses, CIDRs, ports, filesystem paths, image digests, byte sizes)
- Minimum rendered font size: `12.5px`–`16px` (`<= 640px` mobile switches automatically to dedicated vertical stacked SVGs).

## 2. Six Visual Diagram Styles

| Style | Layout / Component | Best Suited Concepts |
| --- | --- | --- |
| **A. Architecture Diagram** | `DockerArchitectureSvg`, `diagramKit` (`RegionBox` + `TechNode`) | Docker Engine (`Client`, `Docker Host`, `Build System`, `Container Runtime`, `Linux Kernel`), Compose stacks, Production tiers |
| **B. Network Topology** | `network-topology`, `BridgeVsDnsSvg`, `PortMappingSvg`, `NetworkModesSvg` | Subnets, `docker0` vs custom bridge, `veth` pairs, `127.0.0.11` DNS, NAT / masquerading, DNAT port mapping |
| **C. Layered Diagram** | `layered-stack`, `ImageLayersCowSvg`, `StorageMountsSvg` | Immutable read-only OCI image layers, OverlayFS `lowerdir`/`upperdir`/`merged`, writable container layer, lock indicators |
| **D. Process Flow** | `left-to-right`, `timeline`, `cycle`, `BuildPipelineSvg`, `CicdPipelineSvg`, `ContainerLifecycleSvg` | `docker build` stages, `docker push`/`pull`, container state transitions, CI/CD release pipeline |
| **E. Sequence Diagram** | `sequence` (`IllustratedSpecCanvas`) | Participant lifelines with time descending vertically: healthcheck readiness (`service_healthy`), request/reply flows |
| **F. Comparison Diagram** | `split-compare`, `ContainerVsVmSvg`, `MultiStageBuildSvg` | Containers vs VMs, Volumes vs Bind Mounts, Bridge vs Host networking, Single-stage vs Multi-stage images |

## 3. Connector & Boundary Standards

- **Solid directional arrow**: direct execution, synchronous API call, or packet flow
- **Dashed arrow**: asynchronous signal, return reply, or ephemeral runtime step
- **Dashed / dotted boundary (`RegionBox`)**: Host, OS kernel, Network subnet, or Build/Runtime subsystem boundary
- **Bidirectional arrow**: two-way data sync (bind mounts, interactive terminal, HTTP request/response pairs)
- **Numbered execution badges (`1`, `2`, `3`...)**: ordered multi-step trace on complex flows

## 4. Existing Diagram Audit Classification

- **Redesigned (Geometric 2D + `diagramKit`)**: `DockerArchitectureSvg.tsx` (full Client -> Engine API -> dockerd -> BuildKit -> containerd -> containerd-shim -> runc -> Containers -> Linux Kernel separation), `IllustratedSpecCanvas.tsx` (added Style E `sequence` & Style B `network-topology`), `roughEngine.tsx` & `primitives.tsx` (replaced RoughJS hand-jitter with crisp geometric primitives).
- **Keep & Upgraded Automatically via Shared Primitives**: `BridgeVsDnsSvg.tsx`, `BuildPipelineSvg.tsx`, `CicdPipelineSvg.tsx`, `ComposeStartupSvg.tsx`, `ContainerLifecycleSvg.tsx`, `ContainerVsVmSvg.tsx`, `HealthcheckLifecycleSvg.tsx`, `ImageLayersCowSvg.tsx`, `MultiStageBuildSvg.tsx`, `NamespacesCgroupsSvg.tsx`, `NetworkModesSvg.tsx`, `PortMappingSvg.tsx`, `RegistryPushPullSvg.tsx`, `StorageMountsSvg.tsx`, `CompactVerticalDiagram.tsx`.
- **Upgraded Specs**: `service-dependency` migrated to `sequence`; `bridge-network`, `container-to-container`, `compose-networking` upgraded to `network-topology`.
- **Replaced / Removed**: All 3D scenes (`src/components/three/*`, `three`, `@react-three/*`) and `@fontsource/patrick-hand` / `roughjs`.
