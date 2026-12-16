# DockerLearn Design System (`DESIGN.md`)

## 1. Typography & Hierarchy

- **Font Pairing** (explicitly avoiding Inter, Roboto, Arial, and Space Grotesk):
  - **Display (`--font-display`)**: `Bricolage Grotesque` for hero headlines, display statements, chapter titles, and section headings (`h1`-`h4`).
  - **Body (`--font-sans`)**: `IBM Plex Sans` for long-form prose, navigation, controls, and table content.
  - **Mono (`--font-mono`)**: `JetBrains Mono` for Dockerfiles, YAML, CLI flags, container IDs, and layer digests.
- **Fluid Scale (`clamp()`) & Minimum Sizes**:
  - **Display**: `clamp(2.35rem, 4.5vw, 3.5rem)` (`56px / 60px` desktop target, tracking `-0.025em`)
  - **H1**: `clamp(1.85rem, 3vw, 2.5rem)` (`40px / 46px` desktop target)
  - **H2**: `clamp(1.5rem, 2.2vw, 1.875rem)` (`30px / 38px` desktop target)
  - **H3**: `clamp(1.2rem, 1.5vw, 1.375rem)` (`22px / 30px` desktop target)
  - **Body Prose (`.lesson-prose`)**: `17px / 28px` (`1.0625rem`, `line-height: 1.65`) inside a `max-w-[68ch]` reading measure.
  - **Small**: `14px / 22px` (`0.875rem`)
  - **Caption**: Minimum `12.5px` (`0.78125rem`) anywhere in the application. **No text below `12.5px`**.
- **Prose Contrast**:
  - Light body copy uses `#292524` on `#FBF9F5` (`> 13:1` WCAG AAA contrast, comfortably exceeding `7:1`).
  - Dark body copy uses `#E7E2D8` on `#12110F` (`> 12:1` contrast).

## 2. Warm Paper & Charcoal Palette

### Core Surfaces (Light Default)
- **Light Mode (Warm Paper Default)**:
  - Background (`--background`): `#FBF9F5`
  - Soft Section Tone (`--surface`): `#F3EFE6`
  - Elevated Surface (`--surface-elevated`): `#FFFDF8`
  - Primary Heading Ink (`--foreground`): `#1C1917`
  - Prose Ink (`--prose`): `#292524`
  - Secondary / Muted (`--muted-foreground`): `#57534E` (WCAG AA+ on warm paper)
  - Confident Primary Accent (`--brand`): `#9A3412` (deep terracotta rust, `> 7:1` on `#FBF9F5`)
  - Accent Subtle Tint (`--brand-subtle`): `#F5E6DC`
- **Dark Mode (Warm Charcoal)**:
  - Background (`--background`): `#12110F`
  - Soft Section Tone (`--surface`): `#1A1815`
  - Elevated Surface (`--surface-elevated`): `#23201C`
  - Primary Ink (`--foreground`): `#F5F2EB`
  - Prose Ink (`--prose`): `#E7E2D8`
  - Secondary / Muted (`--muted-foreground`): `#A8A29E`
  - Primary Accent (`--brand`): `#FB923C`
  - Accent Subtle Tint (`--brand-subtle`): `#321F12`

### Semantic Status Tokens (WCAG AA+)
- **Info (`--info`)**: `#0E5A7A` (light) / `#38BDF8` (dark)
- **Success (`--success`)**: `#166534` (light) / `#4ADE80` (dark)
- **Warning (`--warning`)**: `#A16207` (light) / `#FACC15` (dark)
- **Danger (`--danger`)**: `#991B1B` (light) / `#F87171` (dark)

### Chapter Accent Tokens (`01`-`09`)
Each chapter pairs a distinct earth/mineral accent with a warm subtle fill (`--ch-01` .. `--ch-09`):
1. **Ch 01 (Why Docker Exists)**: Deep Rust (`#9A3412` / `#FB923C`)
2. **Ch 02 (Docker Fundamentals)**: Slate Blue (`#1E40AF` / `#60A5FA`)
3. **Ch 03 (Docker Images)**: Deep Ochre (`#92400E` / `#FBBF24`)
4. **Ch 04 (Docker Containers)**: Pine Teal (`#0F766E` / `#2DD4BF`)
5. **Ch 05 (Docker Networking)**: Forest Green (`#166534` / `#4ADE80`)
6. **Ch 06 (Volumes & Storage)**: Burnt Sienna (`#B45309` / `#F59E0B`)
7. **Ch 07 (Docker Compose)**: Terracotta (`#C2410C` / `#FB923C`)
8. **Ch 08 (Docker Security)**: Crimson (`#9F1239` / `#FB7185`)
9. **Ch 09 (Production Docker)**: Cobalt (`#0E5A7A` / `#38BDF8`)

## 3. Spacing, Separation & Anti-Clutter Rules

- **Spacing Scale**: `4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 / 128` (`px`). Desktop sections use `96px` to `128px` vertical padding.
- **No Divider Lines**: Avoid `border-b`, `border-t`, `<hr>`, and boxed outlines to separate layout regions on Home, Navbar, Footer, documentation layout, and cards. Separate groups through whitespace and subtle background tone shifts (`--background` vs `--surface` vs `--surface-elevated`).
- **Editorial Discipline**: Zero purple/blue hero gradients, zero glassmorphic card grids, zero repetitive icon-in-rounded-square cards, zero stat-counter strips, zero emojis, and zero em dashes (`\u2014`) anywhere in `src/`.

## 4. Motion, 3D Fallbacks & Accessibility

- Wrap routed views in `<MotionConfig reducedMotion="user">` with `Lenis` smooth wheel scrolling (`SmoothScrollProvider`) and subtle keyed `<PageTransition>` + `<ScrollReveal>` bands. Respect `prefers-reduced-motion: reduce` across all animations, Lenis, and active button transforms.
- Lazy-load Three.js (`three`, `@react-three/fiber`, `@react-three/drei`) strictly on **three experiences**: Home hero crate, Exploded 3D Image Layers (`docker-image-layers`), and Container vs VM (`container-vs-vm`), isolated into an on-demand `three-vendor` chunk. Automatically fall back to static 2D SVGs on mobile (`< 768px`), low-power devices, reduced motion, and missing/failed WebGL. Non-3D lessons never load Three.js.
- Maintain `>= 44px` tap targets on navigation/interactive controls, `role="dialog"` / `Escape` keyboard focus restoration on popovers, inline Docker CLI flag hover/focus tooltips (`role="tooltip"`), and readable horizontal-first technical illustrations.
