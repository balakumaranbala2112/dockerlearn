# DockerLearn

> **Understand Docker. Visually.**

![License: MIT](https://img.shields.io/badge/License-MIT-ea580c?style=flat-square)
![React 19](https://img.shields.io/badge/React-19-1c1917?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-1c1917?style=flat-square&logo=typescript)
![Vite](https://img.shields.io/badge/Vite-8-1c1917?style=flat-square&logo=vite)
![Curriculum](https://img.shields.io/badge/Curriculum-9%20Chapters%20%C2%B7%2074%20Lessons-ea580c?style=flat-square)

DockerLearn is an interactive, beginner-to-production Docker learning platform and visual engineering documentation workspace. It combines plain-English explanations, 2D SVG architecture diagrams, multi-OS setup walkthroughs, 8 two-column progressive guided projects (84 total steps with complete starter files and OS command variants), an in-browser build/run visualizer and terminal simulator, 138 CLI commands with A4 PDF export, and optional Supabase cloud progress synchronization.

- **Live Demo**: Set `VITE_PUBLIC_SITE_URL` after deploying to Vercel or static hosting (default local URL: `http://localhost:5173`).
- **Repository**: [`balakumaranbala2112/dockerlearn`](https://github.com/balakumaranbala2112/dockerlearn)

---

## Key Features

- **Three-Column Documentation Experience (`/docs/:chapter/:lesson`)**: Persistent left chapter tree with independent multi-chapter expansion and completion/bookmark badges, centered single-flow MDX lesson content (`Node.js` / `Python` / `Go` `<StackExamples />`, `<GlossaryTerm />` tooltips, `"Behind the Scenes"` sections, mixed-type `<KnowledgeCheck />`), and a right-hand table of contents.
- **2D SVG Architecture Diagram System (`/architecture` & inside lessons)**: Reusable 2D SVG primitives (`--font-diagram: "IBM Plex Sans"`, `--font-mono: "JetBrains Mono"`) covering Client-Daemon-containerd-runc architecture, 7-state container lifecycle transitions, OverlayFS layers and copy-on-write, bridge networking/NAT/DNS, volumes vs bind mounts vs tmpfs, multi-stage builds, Compose dependencies, and CI/CD pipelines.
- **Two-Column Guided Projects (`/projects` & `/projects/:slug`)**: 8 progressive beginner-to-production projects (`84` sequential steps total) featuring a persistent project step sidebar, complete copyable application/Dockerfiles, macOS/Linux vs Windows PowerShell command tabs, annotated terminal outputs, step-specific 2D SVGs, interactive "Done When" checklists, troubleshooting accordions, and full connected architecture summaries upon completion.
- **Setup & Field Guides (`/guides`)**: 16 guides including OS installation instructions for Windows 10/11 (WSL2 + Docker Desktop), macOS Apple Silicon, macOS Intel, Ubuntu, Debian, Fedora, and RHEL/Rocky/AlmaLinux, plus Hello World internals, socket permissions, exit-code debugging, Buildx multi-arch, and rootless hardening.
- **CLI Command Reference & A4 PDF Cheat Sheet (`/commands` & `/cheatsheet`)**: 138 verified commands with expandable flags, interactive detail popovers, Markdown export, and customizable two-column A4 jsPDF export.
- **Browser Playground & Fix-It Challenges (`/tools`, `/challenges`)**: Dockerfile Builder (`7` languages), Build & Run Visualizer, Layer Cache Simulator, Visual Command/Compose Builders, Simulated Docker Terminal, and client-side AST validation challenges *(clearly marked as browser simulations, not live container execution)*.
- **Technical SEO & Static Prerendering**: Per-route canonical URLs, Open Graph/Twitter meta tags, JSON-LD structured data (`Organization`, `WebSite`, `Course`, `LearningResource`, `BreadcrumbList`), `robots.txt`, `sitemap.xml`, and build-time static HTML metadata via `scripts/postbuild-seo.mjs`.
- **Optional Cloud Sync & Shareable Profiles (`/login`, `/register`, `/profile`, `/u/:username`)**: 100% of learning content works anonymously via `localStorage`; signing in with Supabase enables multi-device sync, PostgreSQL-verified badges, and `1200x630` PNG achievement cards.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, React Router 7
- **Styling & UI**: Tailwind CSS v4, Radix UI, Lucide Icons, Framer Motion, Lenis
- **Content & Code**: MDX (`@mdx-js/rollup`, `@mdx-js/react`), Shiki
- **State & Export**: Zustand (`persist` to `localStorage`), jsPDF
- **Backend (Optional Auth & Sync)**: Supabase (`@supabase/supabase-js` with PostgreSQL Row Level Security)
- **Testing**: Node test runner (`tests/verify-platform.mjs`), Playwright E2E (`tests/e2e/smoke.spec.ts`)

---

## Architecture Overview

```text
src/
  app/                 App root & Router (scroll preservation across /docs routes, WelcomePopup)
  components/
    commands/          Command popovers & CheatSheetDownloadDialog
    documentation/     MDX components, KnowledgeCheck, StackExamples, CodeBlock, TOC links
    illustrations/     2D SVG diagramKit primitives & 16 interactive diagram components
    layout/            Navbar, DocsLayout (3-column), Footer, ThemeToggle
    navigation/        ChapterSidebar, Breadcrumbs, TableOfContents, SearchDialog (Cmd+K)
    onboarding/        First-visit dismissible WelcomePopup
    tools/             Build/Run Visualizer, Terminal Simulator, Dockerfile & Compose builders
  content/             74 MDX lessons across chapter-01 .. chapter-09 + raw lesson registry
  data/                Curriculum metadata, 138 CLI commands, 16 field guides, 8 projects, glossary
  hooks/               useDocumentTitle (dynamic title, canonical, OG, Twitter, JSON-LD)
  lib/                 dockerSimulator, dockerfileMatrix, cheatSheetGenerator, mdxToMarkdown, seoSchemas
  pages/               Home, Documentation, RawLesson, ArchitectureLab, Projects, Guides, Commands, Tools, Auth, Profile
scripts/
  postbuild-seo.mjs    Generates dist/sitemap.xml, dist/robots.txt, and static route HTML metadata
tests/
  verify-platform.mjs  Content, typography, SVG, command parity, route & PDF integrity checks
  e2e/smoke.spec.ts    Playwright end-to-end tests across 375px..1920px viewports
```

---

## Local Installation & Development

```bash
git clone https://github.com/balakumaranbala2112/dockerlearn.git
cd dockerlearn
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env` or `.env.local`):

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_PUBLIC_SITE_URL` | Recommended | Base URL used for PDF cheat sheet footer links, canonical URLs, `sitemap.xml`, OAuth callbacks, and public profile links. |
| `VITE_SUPABASE_URL` | Optional (for cloud sync) | Supabase Project URL (`https://<project-ref>.supabase.co`). |
| `VITE_SUPABASE_ANON_KEY` | Optional (for cloud sync) | Public Supabase `anon` / publishable key. Never put a `service_role` key in client code. |

---

## Supabase Setup (Optional)

If you want user authentication, cloud progress sync, and public `/u/:username` profiles:

1. Run [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) in your Supabase **SQL Editor**. It configures tables (`profiles`, `lesson_progress`, `guide_progress`, `project_progress`, `quiz_attempts`, `badge_awards`, `share_cards`), RLS policies, and `reconcile_user_badges()`.
2. In **Supabase -> Authentication -> URL Configuration**, set your Site URL and add `/profile` and `/reset-password` redirect URLs for both `http://localhost:5173` and your production domain.
3. Optionally enable **Google** or **GitHub** OAuth providers using Supabase's `/auth/v1/callback` URL.

---

## Verification & Production Build

```bash
# Strict TypeScript check
npm run typecheck

# Platform integrity suite (curriculum, MDX anchors, 138 CLI commands, SVGs, PDF export, routes)
npm test

# Validate all 44 project starter/Compose/Dockerfile/Nginx configs
npm run test:labs

# Production build + static SEO prerendering & sitemap.xml / robots.txt
npm run build

# Playwright end-to-end verification (CSP headers, tooltips, projects, 360..1920px viewports, all routes)
npm run test:e2e

# Run the entire verification pipeline in one command
npm run verify:all
```

---

## Deployment

### Vercel (Primary Recommended Host)

1. Import `balakumaranbala2112/dockerlearn` in Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
2. Configure `VITE_PUBLIC_SITE_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` in Environment Variables.
3. [vercel.json](vercel.json) enforces production security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), immutable caching on `/assets/*`, `no-cache` on HTML/SEO files, and SPA fallback routing that preserves HTTP `404` for missing static assets.
4. See [docs/deployment/VERCEL_DEPLOYMENT.md](docs/deployment/VERCEL_DEPLOYMENT.md) and [docs/deployment/PRODUCTION_LAUNCH_CHECKLIST.md](docs/deployment/PRODUCTION_LAUNCH_CHECKLIST.md).

### Docker / Unprivileged Nginx (Port `8080`)

```bash
docker build \
  --build-arg VITE_PUBLIC_SITE_URL="https://your-domain.example.com" \
  --build-arg VITE_SUPABASE_URL="https://your-project-ref.supabase.co" \
  --build-arg VITE_SUPABASE_ANON_KEY="your-anon-key" \
  -t dockerlearn:release .

docker run -d --name dockerlearn-web -p 8080:8080 dockerlearn:release

# Verify non-root user, healthcheck, security headers, deep-link routing, and 404 assets
docker exec dockerlearn-web id
curl -sI http://127.0.0.1:8080/
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8080/projects/nginx
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8080/assets/does-not-exist.js
```

---

## Contributing & Security

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.
- Use `.github/ISSUE_TEMPLATE/` and `.github/pull_request_template.md` when reporting bugs or proposing improvements.
- See [SECURITY.md](SECURITY.md) for responsible vulnerability reporting.

---

## License

Licensed under the [MIT License](LICENSE). Copyright (c) 2026 K BALAKUMARAN.
