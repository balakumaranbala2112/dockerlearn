# Changelog

All notable verifiable changes to DockerLearn are documented in this file.
Dates reflect repository preparation; no public GitHub tag or external release is claimed unless explicitly pushed and published by a maintainer.

## [Unreleased]

### Added
- **Guided Projects Overhaul**: Added explicit `learningObjectives` cards with direct "Start Project" / "Continue Step" launch CTAs, streamlined step counts across all 8 guided projects (`lab-01`..`lab-08`) to remove redundant filler steps, made optional troubleshooting/checkpoints truly purposeful, and added strictly step-specific progressive 2D SVG renderers so future unintroduced resources never appear prematurely.
- **GitHub-Inspired Achievement Badges**: Built `AchievementBadgeGrid` with custom 2D hexagonal SVG emblems for core milestones and all 9 chapters, displaying earned timestamps and locked requirements across both private `/profile` and public `/u/:username` views.
- **Documentation Reading & Navigation**: Fixed `WelcomePopup` onboarding tour layering with `createPortal(..., document.body)` so it always renders cleanly above sidebars and headers; added `IntersectionObserver` scroll-spy tracking to the right-hand table of contents (`TableOfContents.tsx`); redesigned compact Previous/Next lesson cards (`PreviousNextNavigation.tsx`).
- **Home Architecture Flow**: Replaced homepage static card strip with an interactive `DockerfileToContainerFlowSvg` showing Build Phase (`Dockerfile` + `Build Context` -> `BuildKit`) -> Immutable Image (`OCI layers`) -> Runtime Phase (`docker run` -> thin writable layer + PID 1 app), while removing the redundant homepage mini writable-layer card section.
- **Deployment, CI & Release Kit**: Added `.github/workflows/ci.yml` (`typecheck`, `test`, `build`, `test:e2e`), `.github/release.yml`, Vercel/Firebase/GitHub Actions/Rollback documentation under `docs/deployment/`, and marketing & capture scripts under `docs/marketing/`.

### Changed
- **Field Guides Experience**: Rebuilt `FieldGuidesPage.tsx` with a horizontal guide switcher + dropdown selector, wide single reading column (`max-w-3xl`), live `On This Guide` section scroll tracking, quick-copy commands, and sequential Previous/Next guide navigation.
- **Store Persistence Integrity**: Updated `PROJECT_STEP_COUNTS` sanitization inside `useLearningStore.ts` to match actual per-project step totals cleanly across browser reloads and backup imports.

### Verified Core Platform Scope (Pre-existing Baseline)
- 9 learning chapters with 74 sequential MDX lessons (`All` topics verified in CI tests).
- 16 custom 2D SVG interactive diagrams and Visual Architecture Lab.
- 138 searchable CLI command references with interactive A4 PDF and Markdown cheat-sheet export.
- Interactive Dockerfile & Compose Builder, Build/Run/Network/Volume/Compose/Registry Visualizer, Simulated Docker Terminal, and Break-It/Fix-It Challenges.
- Optional Supabase authentication, server-verified badge triggers, and public learner profile cards.
