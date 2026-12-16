# DockerLearn Design System (`DESIGN.md`)

## 1. Typography & Readability Rules

- **Font Pairing**:
  - **Display (`--font-display`)**: `Plus Jakarta Sans` for page titles, lesson hero headlines, section headings (`h1`–`h4`), and card headers.
  - **Body (`--font-sans`)**: `Inter` for prose, navigation, and controls.
  - **Mono (`--font-mono`)**: `JetBrains Mono` for Dockerfiles, YAML, CLI commands, digests, and diagram protocols.
- **Prose Readability**:
  - Long-form lesson body text renders at `16px` mobile / `17px` desktop (`line-height: 1.75`) inside a `max-w-[70ch]` column (`.lesson-prose`).
  - Body text uses high-contrast ink (`--prose`: `#1e293b` light / `#e2e8f0` dark), never muted grey.
  - `--muted-foreground` (`#475569` light / `#94a3b8` dark) is reserved strictly for secondary metadata, captions, and breadcrumbs.
- **Minimum Font Size**:
  - **No text below `12px` (`text-xs`)** anywhere in the application, including badges, kbd hints, and diagram labels. Enforced via `tests/verify-platform.mjs`.

## 2. Color Palette & Chapter Accents

### Core Neutrals
- **Light Mode**: Background `#ffffff`, Surface `#f8fafc`, Foreground `#0f172a`, Border `#e2e8f0`.
- **Dark Mode**: Background `#090b0f`, Surface `#0f131a`, Foreground `#f8fafc`, Border `#1e2736`.

### Semantic Status Tokens (WCAG AA)
- **Info (`--info`)**: `#0369a1` (light) / `#38bdf8` (dark)
- **Success (`--success`)**: `#047857` (light) / `#34d399` (dark)
- **Warning (`--warning`)**: `#b45309` (light) / `#fbbf24` (dark)
- **Danger (`--danger`)**: `#b91c1c` (light) / `#f87171` (dark)

### Chapter Accent Tokens (`01`–`09`)
Each chapter owns a distinct accent + subtle tint pair (`--ch-01` .. `--ch-09` and `--ch-01-subtle` .. `--ch-09-subtle`) applied to lesson hero headers, chapter progress bars, sidebar markers, and HomePage chapter cards:
1. **Ch 01 — Why Docker Exists**: Sky (`#0369a1` / `#38bdf8`)
2. **Ch 02 — Docker Fundamentals**: Indigo (`#4338ca` / `#818cf8`)
3. **Ch 03 — Docker Images**: Violet (`#6d28d9` / `#a78bfa`)
4. **Ch 04 — Docker Containers**: Teal (`#0f766e` / `#2dd4bf`)
5. **Ch 05 — Docker Networking**: Emerald (`#047857` / `#34d399`)
6. **Ch 06 — Volumes & Storage**: Amber (`#b45309` / `#fbbf24`)
7. **Ch 07 — Docker Compose**: Orange (`#c2410c` / `#fb923c`)
8. **Ch 08 — Docker Security**: Rose (`#be123c` / `#fb7185`)
9. **Ch 09 — Production Docker**: Cyan (`#0e7490` / `#22d3ee`)

## 3. Motion & Accessibility

- Wrap routed views in `<MotionConfig reducedMotion="user">` so all Framer Motion transitions honor OS `prefers-reduced-motion`.
- Keep motion functional and restrained (subtle entrance fades, progress transitions, interactive step highlights).
- All interactive elements preserve visible `focus-visible:ring-2` outlines and semantic landmarks.
