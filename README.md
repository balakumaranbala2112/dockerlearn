# DockerLearn

> **Understand Docker Visually. Master It Practically.**

DockerLearn is a frontend-first interactive Docker learning platform and technical documentation portal covering container fundamentals, image layering, kernel isolation, networking, persistent storage, Docker Compose, security hardening, and production deployment.

## Key Features

- **9 Structured Chapters & 74 Visual Topics**: Beginner-first plain-language MDX lessons paired with collapsible `Go Deeper` kernel/OS internals, hoverable `<GlossaryTerm />` definitions, `<StackExamples />` (`Node.js` / `Python` / `Go`) code switching, **Copy Markdown** + raw `/docs/.../raw` views, and **inline Docker flag hover tooltips** inside lesson command blocks.
- **Handcrafted Horizontal SVG Illustrations + Lazy 3D Views**: Custom borderless SVG architecture diagrams (`Stack`, `Layer`, `Container`, `Network`, `Volume`, `Host`, `Registry`) with interactive step-by-step captions in **Visual Architecture Lab** (`/architecture`) and every lesson, plus lazy-loaded WebGL 3D views (Hero shipping crate, Exploded 3D Image Layers, Container vs VM) that automatically fall back to static 2D SVGs on mobile, low-power devices, reduced motion, or missing WebGL.
- **Interactive Playground (`/tools`)**:
  - **Build & Run Visualizer** (`/tools/visualizer`): Step through `"What happens when you docker build"` (BuildKit pipeline, cache hits/misses, stacked layers, file trees) and `"What happens when you docker run"` (interactive OverlayFS Copy-on-Write, whiteout `.wh.` markers, namespaces, bridge veth, and named volumes).
  - **Dockerfile Builder** (`/tools/dockerfile-builder`): All 7 `docker init` languages (`Node.js`, `Python`, `Go`, `Rust`, `Java`, `PHP`, `ASP.NET Core`) with `.dockerignore`, `compose.yaml`, line-by-line explanations, and **Bad vs Good** comparison toggle.
  - **Simulated Docker Terminal** (`/tools/terminal`): In-browser Docker CLI simulator (`run`, `ps`, `images`, `pull`, `build`, `stop`, `rm`, `logs`, `exec`, `network`, `volume`, `compose`, `system`, `inspect`, `stats`, `context`) with live topology view and deep-link `?cmd=` execution.
  - **Layer Cache Simulator** (`/tools/cache-simulator`) & **Visual Command / Compose Builders** (`/tools/builders`).
- **138-Command Verified CLI Reference (`/commands`)**: Organized across 12 groups (`Images`, `Containers`, `Run Flag Variants`, `Exec & Logs`, `Networks`, `Volumes`, `Build & Buildx`, `Registry`, `Compose`, `System & Cleanup`, `Inspect & Debug`, `Contexts`) with accessible flag-breakdown popovers, common mistakes, sample output, and one-click `"Try in terminal"`.
- **80-Step Guided Practical Projects (`/projects`)**: 8 beginner-first guided projects (10 focused steps each) with one step visible at a time, inside SVG visuals, common error fixes, checkpoints, and browser-saved step progress.
- **5-Type Knowledge Checks, Chapter Tests & Local Progress (`/progress`)**: Every lesson includes 4-5 mixed questions alongside 9 **Chapter Final Tests** (`/quiz/:chapterSlug`) and JSON Export/Import progress backup (`localStorage`, no account required).

## Tech Stack

- **Frontend**: React 19, Vite, TypeScript
- **Styling & Typography**: Tailwind CSS v4, Radix UI, Lucide React (`Bricolage Grotesque`, `IBM Plex Sans`, `JetBrains Mono`)
- **Illustrations, Motion & 3D**: Custom borderless SVG kit, Framer Motion, Lenis smooth scroll, lazy-loaded Three.js / `@react-three/fiber` / `@react-three/drei`
- **Content & Highlighting**: `@mdx-js/rollup`, `@mdx-js/react`, Shiki
- **Routing & State**: React Router, Zustand (`persist` middleware to LocalStorage)
- **Verification**: Node `node:test`, Playwright E2E

## Configuration

Optional GitHub Star count, Edit link, and Request Changes links live in [src/config/site.ts](src/config/site.ts). Fill in `owner` and `repo` to activate live GitHub stars and deep links.

## Local Development

```bash
npm install
npm run dev
```

## Verification & Production Build

```bash
# TypeScript type-check
npm run typecheck

# Curriculum, anchors, diagrams, font minimum (>=12.5px), zero em dashes, zero dividers, >=120 CLI commands, 74 quiz checks
npm test

# Production build (outputs static bundle to dist/)
npm run build

# Playwright end-to-end smoke suite (builds & serves dist/ on :4173)
npm run test:e2e
```

## Deployment

- **Static Hosts (Vercel / Netlify / Cloudflare Pages)**: Configured via `vercel.json` and `public/_redirects` for client-side SPA routing (`dist/` output).
- **Docker Container**: Multi-stage build included in `Dockerfile` and `nginx.conf`:

```bash
docker build -t dockerlearn:1.0.0 .
docker run -d --name dockerlearn -p 8080:80 dockerlearn:1.0.0
```
