# Changelog

All notable verifiable changes to DockerLearn are documented in this file.
Dates reflect repository preparation; no public GitHub tag or external release is claimed unless explicitly pushed and published by a maintainer.

## [Unreleased]

### Added
- **Beginner-First Guided Projects Overhaul (`84` steps across Labs 01-08)**: Expanded Projects 01-08 to sequential beginner-friendly walkthroughs (`9 / 10 / 9 / 11 / 11 / 11 / 10 / 13` steps) featuring complete copyable application/Docker files, macOS/Linux and Windows PowerShell command variants, line-annotated terminal outputs, "Before You Start" and interactive "Done When" checklists, troubleshooting accordions, optional cleanup commands, and 1:1 progressive step SVG diagrams plus Final Connected Architecture summaries.
- **Portal Tooltip Layering (`FloatingPortal`)**: Rendered `GlossaryTerm`, `DockerFlagTooltipCard`, and `AchievementBadgeGrid` tooltips in a fixed `document.body` portal (`--z-tooltip: 90`) with viewport edge clamping, top/bottom flip, 150ms hover grace, mobile tap toggle, and `Escape`/scroll dismissal so clipped overflow containers never cut popovers behind sidebars.
- **Production Hardening & Security**: Added `Content-Security-Policy` (`script-src 'self'` via external `/theme-init.js`), `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy` across `vercel.json` and `nginx.conf`; migrated container runtime to non-root `nginxinc/nginx-unprivileged:1.27.5-alpine` on port `8080` with `HEALTHCHECK` and `.dockerignore`; added dedicated `NotFoundPage` (`noindex`), missing-asset `404` preservation, chunk-preload recovery (`vite:preloadError`), `og:image`, and `scripts/verify-rls.mjs`.
- **Automated Verification & CI Pipeline**: Added `scripts/verify-project-labs.mjs` (`npm run test:labs`), `scripts/serve-dist-with-headers.mjs`, `npm run verify:all`, `.github/dependabot.yml`, and hardened `.github/workflows/ci.yml` (`npm audit`, project config validation, Docker non-root/header smoke test, and full-route CSP E2E checks).
- **GitHub-Inspired Achievement Badges**: Built standalone 2D hexagonal SVG emblems (`AchievementBadgeGrid`) with locked, unlocked, and Gold states plus accessible interactive popovers across `/profile` and `/u/:username`.

### Changed
- **Project Progression, Sync & Migration Integrity**: Derived `getProjectStepCount` cleanly from `GUIDED_PROJECTS` (removing hardcoded step count maps), added Zustand `persist` `version: 1` migration (`migrateLearningState`), eliminated the `progressSync.ts` async overwrite race via `localProgressRevision` and `mergeProjectProgress` (preserving `Previous Step` and `pendingProjectResets`), added `?step=N` URL syncing, Lenis smooth-scroll integration (`src/lib/scroll.ts`), `aria-live` step announcements, and sticky mobile step controls.
- **Performance & Accessibility Optimization**: Fixed route/lesson Suspense height to eliminate footer layout shifts (`CLS <= 0.003`), loaded `HomePage` eagerly without blocking initial render, added missing `aria-label` on `ReadingProgress` (`role="progressbar"`), tightened button accessible names and heading hierarchy, and removed unused `@xyflow/react` and `@dagrejs/dagre` dependencies.
- **Placeholder Secrets Hygiene**: Replaced live example values in `.env.example` with safe placeholder templates.

### Verified Core Platform Scope (Pre-existing Baseline)
- 9 learning chapters with 74 sequential MDX lessons (`All` topics verified in CI tests).
- 16 custom 2D SVG interactive diagrams and Visual Architecture Lab.
- 138 searchable CLI command references with interactive A4 PDF and Markdown cheat-sheet export.
- Interactive Dockerfile & Compose Builder, Build/Run/Network/Volume/Compose/Registry Visualizer, Simulated Docker Terminal, and Break-It/Fix-It Challenges.
