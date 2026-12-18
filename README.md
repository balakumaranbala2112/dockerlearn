# DockerLearn

> **Understand Docker Visually. Master It Practically.**

DockerLearn is a visual, beginner-to-production Docker learning platform and interactive engineering laboratory. It combines plain-English lessons, precision 2D architecture diagrams, step-by-step OS setup guides, progressive multi-panel projects, an interactive terminal/build visualizer simulator, a 138-command reference with A4 PDF export, and optional Supabase cloud synchronization with verified developer achievement cards.

---

## Key Features

- **Single Continuous Learning Path (9 Chapters · 74 Lessons)**: Plain-language explanations flowing cleanly into real-world examples, `"Behind the Scenes"` sections, interactive `<StackExamples />` (`Node.js` / `Python` / `Go`), hoverable `<GlossaryTerm />` definitions, and 4–5 mixed-type interactive checks per lesson.
- **10-Stage Newcomer Journey (`/`)**: Clear onboarding track (`Understand Docker -> Install Docker -> Run Hello World -> Images -> Containers -> Networking -> Volumes -> Compose -> Projects -> Production`) tracking completion in both localStorage and signed-in accounts.
- **6-Style Geometric 2D Diagram Design System**: Precision 2D SVG illustrations (`--font-diagram: "IBM Plex Sans"`, `--font-mono: "JetBrains Mono"`) covering Architecture, Network Topology, Layered Storage, Process Flow, Sequence Lifelines, and Comparison diagrams across all lessons and `/architecture`.
- **Expanded Setup & Field Guides (`/guides`)**:
  - Official OS installation guides for **Windows 10/11 (WSL2 + Docker Desktop)**, **macOS Apple Silicon**, **macOS Intel**, **Ubuntu**, **Debian**, **Fedora**, and **RHEL / Rocky / AlmaLinux**.
  - Step-by-step **Hello World Execution Guide** (`docker version`, `pull`, `images`, `run`, `ps -a`) with interactive sequence diagram.
  - Docker Desktop vs Engine, Compose V2 install, Linux socket permissions, Docker Hub publishing, troubleshooting exit codes (`126/127/137/139/143`), Buildx multi-arch, BuildKit secrets, and rootless hardening.
- **3-Panel Progressive Architecture Projects (`/projects`)**: 8 multi-stage projects where the 2D container, bridge network (`veth`, `bridge`, NAT/MASQUERADE, DNAT, `127.0.0.11` DNS), and volume architecture evolve step by step alongside instructions, expected output, common errors, checkpoints, and simulated sandbox commands.
- **Responsive CLI Command Cards & Redesigned PDF Cheat Sheet (`/commands` & `/cheatsheet`)**:
  - 138 verified commands in a two-column responsive card grid with inline expandable flags, popovers, and `"Try in terminal"` links.
  - Rebuilt A4 two-column jsPDF layout engine measuring exact card heights before placement (never splits a card across columns or pages, keeps section headers attached, stamps date and clickable `VITE_PUBLIC_SITE_URL` in headers/footers).
- **Interactive Playground (`/tools`) & Fix-It Challenges (`/challenges`)**: Dockerfile Builder (`7` languages), Build & Run Visualizer, Layer Cache Simulator, Simulated Docker Terminal, Visual Compose Builder, and AST-verified debugging incidents. *(Clearly labeled as browser simulations rather than live Linux containers.)*
- **Optional Cloud Sync, Badges & Shareable Cards (`/login`, `/register`, `/profile`, `/u/:username`)**:
  - Anonymous visitors retain 100% reading and local progress access via `localStorage`.
  - Authenticated users sync progress via Supabase PostgreSQL + strict Row Level Security, receive server-verified `badge_awards` from PostgreSQL triggers/RPCs, customize public/private profiles, and export high-DPI `1200x630` PNG achievement cards.

---

## Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env` or `.env.local` with real secrets):

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_PUBLIC_SITE_URL` | Recommended | Canonical base URL printed as a clickable link in the generated PDF Cheat Sheet footer and used for OAuth callbacks & `/u/:username` share URLs (e.g. `https://dockerlearn.example.com`). |
| `VITE_SUPABASE_URL` | For auth/sync | Supabase Project URL (`https://<project-ref>.supabase.co`). |
| `VITE_SUPABASE_ANON_KEY` | For auth/sync | Public Supabase `anon` key. **Never expose `service_role` in frontend code.** |

---

## Supabase Database & OAuth Setup

1. **Apply the SQL Migration**:
   Run [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) in your Supabase **SQL Editor** (or via `supabase db push`). This creates:
   - Tables with indexes & constraints: `profiles`, `lesson_progress`, `guide_progress`, `project_progress`, `quiz_attempts`, `badge_awards`, `share_cards`.
   - Strict **Row Level Security (RLS)** on all 7 tables (`profiles` public read only when `is_public = true`, email addresses never exposed).
   - Server-side `handle_new_user()` profile initializer and `reconcile_user_badges()` / `sync_my_badges()` functions (client writes to `badge_awards` are blocked by RLS).

2. **Configure Authentication Redirect URLs (Supabase Dashboard -> Authentication -> URL Configuration)**:
   - Set **Site URL** to your production domain (`https://your-domain.com`) or `http://localhost:5173` locally.
   - Add Redirect URLs:
     - `http://localhost:5173/profile`
     - `http://localhost:5173/reset-password`
     - `https://your-domain.com/profile`
     - `https://your-domain.com/reset-password`

3. **Enable Google OAuth (Authentication -> Providers -> Google)**:
   - In Google Cloud Console -> APIs & Services -> Credentials -> Create **OAuth Client ID** (`Web application`).
   - Add Authorized redirect URI: `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback`.
   - Paste the Google **Client ID** and **Client Secret** into Supabase -> Authentication -> Providers -> Google and toggle **Enable**.

4. **Enable GitHub OAuth (Authentication -> Providers -> GitHub)**:
   - In GitHub Developer Settings -> **OAuth Apps** -> New OAuth App.
   - Set Authorization callback URL: `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback`.
   - Paste the GitHub **Client ID** and **Client Secret** into Supabase -> Authentication -> Providers -> GitHub and toggle **Enable**.

---

## PDF Configuration

The client-side PDF generator (`src/lib/cheatSheetGenerator.ts`) pulls `SITE_CONFIG.publicUrl` from `VITE_PUBLIC_SITE_URL` (`src/config/site.ts`). Update `VITE_PUBLIC_SITE_URL` in Vercel/local `.env` to change the clickable footer link across all exported PDF pages with zero code edits.

---

## Local Development, Testing & Verification

```bash
npm install
npm run dev
```

Run the full verification suite:

```bash
# TypeScript strict check
npm run typecheck

# Platform integrity checks: curriculum (9 chapters / 74 topics), anchors, glossary resolution,
# 138-command simulator parity, Dockerfile Builder matrix, zero 3D/RoughJS/ReadingDepth,
# PDF generation & SQL RLS verification
npm test

# Production build (outputs dist/)
npm run build

# Playwright end-to-end suite (builds/previews dist/ and verifies flows + 320..1440px viewports)
npm run test:e2e
```

---

## Deployment on Vercel

1. Import `balakumaranbala2112/dockerlearn` in Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
2. Add Environment Variables in Vercel Project Settings:
   - `VITE_PUBLIC_SITE_URL`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. SPA rewrites are configured in [vercel.json](vercel.json) (`/(.*) -> /index.html`).

---

## Contributing & Branch Protection

Direct editing of live lesson files in production UI is disabled so curriculum accuracy stays protected. Visitors can suggest improvements, report errors, or request topics via structured GitHub Issues from every lesson footer (`Suggestion -> Maintainer Review -> Pull Request -> Automated Checks -> Merge`).

Recommended GitHub repository settings on `main`:
- Require a pull request before merging (minimum 1 maintainer approval).
- Require status checks to pass (`npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`).
- Restrict direct pushes / force-pushes to `main`.
