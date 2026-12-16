# DockerLearn

> **Understand Docker Visually. Master It Practically.**

DockerLearn is a frontend-first interactive Docker learning platform and technical documentation portal covering container fundamentals, image layering, kernel isolation, networking, persistent storage, Docker Compose, security hardening, and production deployment.

## Key Features

- **9 Structured Chapters · 74 Visual Topics**: Beginner-first plain-language MDX lessons paired with collapsible `Go Deeper` kernel/OS internals, hoverable `<GlossaryTerm />` definitions, and Stack-Synced (`Node.js` / `Python` / `Go`) examples.
- **Interactive Diagram Engine**: Auto-laid-out `@xyflow/react` diagrams (`layered-stack`, `left-to-right`, `split-compare`, `timeline`, `cycle`, `grid`) with animated data-flow dots, play/step/reset narration, zoom/pan, node inspection, and keyboard support—plus dedicated **Visual Architecture Lab** (`/architecture`).
- **5-Type Knowledge Checks & Chapter Final Tests**: Every lesson includes 4–5 interactive questions (`Single Choice`, `Select All That Apply`, `Order the Steps`, `Fill the Command`, `Spot the Bug`), alongside 9 10-question **Chapter Final Tests** (`/quiz/:chapterSlug`), XP, daily streaks, achievement badges, and a **Review Your Weak Topics** queue (`/progress`).
- **Interactive Tools Workbench (`/tools`)**:
  - **Dockerfile Builder** (`/tools/dockerfile-builder`): Supports all 7 `docker init` languages (`Node.js`, `Python`, `Go`, `Rust`, `Java`, `PHP`, `ASP.NET Core`) with `.dockerignore`, `compose.yaml`, line-by-line explanations, and a **Bad vs Good** comparison toggle.
  - **Simulated Docker Terminal** (`/tools/terminal`): In-browser TypeScript simulator (`run`, `ps`, `images`, `pull`, `build`, `stop`, `rm`, `logs`, `exec`, `network`, `volume`, `compose`) with live container/network/volume topology view and curated links to real online sandboxes.
  - **Layer Cache Simulator** (`/tools/cache-simulator`): Reorder Dockerfile steps and test file edits to observe cache hits and rebuild cascades.
  - **Visual Command & Compose Builders** (`/tools/builders`): Interactive `docker run` flag composer and visual Compose YAML builder.
  - **8 Auto-Checked Guided Labs** (`/projects`) & **6 Break-It / Fix-It Challenges** (`/challenges`).
  - **Searchable Glossary** (`/glossary`), **Printable Desk Cheat Sheet** (`/cheatsheet`), **Curated Learning Paths** on the homepage, and unified `Cmd+K` search across lessons, CLI commands, glossary terms, and tools.

## Tech Stack

- **Frontend**: React 19, Vite, TypeScript
- **Styling**: Tailwind CSS v4, Radix UI primitives, Lucide React
- **Diagrams & Animation**: `@xyflow/react`, `@dagrejs/dagre`, custom SVG diagrams, Framer Motion
- **Content & Highlighting**: `@mdx-js/rollup`, `@mdx-js/react`, Shiki
- **Routing & State**: React Router, Zustand (`persist` middleware to LocalStorage)
- **Verification**: Node `node:test`, Playwright E2E

## Local Development

```bash
npm install
npm run dev
```

## Verification & Production Build

```bash
# TypeScript type-check
npm run typecheck

# Curriculum, TOC anchors, diagram IDs, font-size & 74-lesson quiz schema integrity tests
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
