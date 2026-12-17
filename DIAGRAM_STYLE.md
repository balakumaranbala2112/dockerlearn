# DockerLearn Diagram Style Specification

Extracted directly from `reference/docker.excalidraw` (5,303 active elements across rectangles, ellipses, lines, arrows, and text) and adapted onto DockerLearn's color tokens (`src/styles/index.css`) and light/dark themes.

## 1. Empirical Measurements from `reference/docker.excalidraw`

| Property | Observed Values in Reference | Rule for DockerLearn SVG Kit |
| --- | --- | --- |
| `roughness` | `1` on 5,303 / 5,303 elements (100%) | Use `roughness: 1` (`bowing: 0.65`) via deterministic `rough.generator()` with stable coordinates-based seeds |
| `fillStyle` | `solid` on 5,303 / 5,303 elements (100%) | Always fill component shapes with `fillStyle: "solid"` (never `hachure` or `cross-hatch`) |
| `strokeWidth` | `2` (2,788), `3` (1,092), `2.5` (632), `1` (415) | Standard components `2px`, dashed group regions & host frames `2.5px`, active highlights `2.75px`, subtle annotations `1.5px` |
| `strokeStyle` | `solid` (5,172) for primary elements; `dashed` (131) for boundaries & transient frames | Use `solid` for fixed boxes/layers/pipelines; use `dashed` (`disableMultiStroke: true`, `[8, 6]`) for Host/Network/Container group regions and writable container lids |
| `roundness` | `{"type": 3}` on 83% of rectangles; `{"type": 2}` on 100% of arrows | Adaptive rounded corners (`rx ~ 12-16px`) on boxes and group regions; smooth curved/linear paths on connectors |
| `opacity` | `100` on 5,303 / 5,303 elements (100%) | Full opacity strokes and crisp theme-aware tinted fills (`var(--ch-XX-subtle)`) |
| `fontFamily` | `1` (Virgil handwritten, 929) for titles & labels; `3` (Cascadia monospace, 708) for commands, flags & paths | Use `--font-diagram` (`"Patrick Hand"`, cursive fallback) for titles, callouts, subtitles, and region labels; use `--font-mono` (`"JetBrains Mono"`) for CLI commands, paths, IPs, ports, and layer sizes |
| `fontSize` | Titles `24-36px`, box titles `18-22px`, notes/paths `14-17px` | Keep rendered SVG typography legible (`>= 14px` in desktop viewBox, separate vertical layout `< 640px` at `14.5-16px`) |
| `arrows` | `100%` have `endArrowhead: "arrow"`; `21%` bidirectional (`startArrowhead: "arrow"`); `elbowed: false` | Sketch-rendered curved or direct connectors with hand-drawn open `V` arrowheads (`end` default, optional `start`) and optional animated packet dots respecting `prefers-reduced-motion` |
| Arrow labels | 73 / 111 arrows carry transparent midpoint labels (zero pill backgrounds) | Place arrow text cleanly alongside or over the midpoint using `--font-diagram` / `--font-mono` without boxed pills |
| Groups & Regions | 72 large dashed regions with title in top-left corner (`relX: 16-30`, `relY: 8-17`) | Render `GroupRegion` as a dashed rounded rectangle with a bold handwritten title in the top-left corner inside the boundary |
| Icons / Vector Symbols | 0 embedded bitmap files; custom multi-shape vectors (stacked disks for DB/volumes, dashed server racks, layered slices) | Use rough-sketched vector glyphs (`cylinder` for registries/volumes/DB, `lock` for immutable layers, `container`, `host`, `cloud`, `network`) — never generic bitmap clipart |

## 2. Color Palette & Theme Mapping

- Retain DockerLearn's warm editorial paper light ground (`#FBF9F5`) and dark surface ground (`#11100E`), brand terracotta accent (`#9A3412` light / `#F97316` dark), and per-chapter `--ch-01` .. `--ch-09` stroke + `--ch-XX-subtle` solid fills.
- Never hardcode Excalidraw `#ffffff` / `#000000` hex colors inside diagram components so diagrams adapt automatically between light and dark themes.

## 3. Interaction & Layout Rules

- **Desktop (`>= 640px`)**: Wide horizontal flow with generous whitespace, clickable components opening `FloatingNodeCallout`, and `StepControls` + plain narration caption directly underneath (no outer frame/box around diagrams).
- **Mobile (`< 640px`)**: Automatically switch to `CompactVerticalDiagram` drawn with the same RoughJS hand-sketched style so every text node stays readable (`>= 14px`) without horizontal scrolling.
- **Accessibility**: Keyboard-focusable (`tabIndex={0}`, `Enter` / `Space`) interactive nodes, `role="img"` + `aria-label` on SVGs, and `useReducedMotion()` support for packet animations and auto-play walkthroughs.
