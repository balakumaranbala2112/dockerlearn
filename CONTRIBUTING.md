# Contributing to DockerLearn

Thank you for helping improve DockerLearn. Every lesson, 2D SVG diagram, command entry, and interactive tool follows clear engineering and editorial standards so beginners get accurate, approachable explanations.

## Local Development Setup

```bash
git clone https://github.com/balakumaranbala2112/dockerlearn.git
cd dockerlearn
npm install
npm run dev
```

To test optional cloud progress sync with Supabase, copy `.env.example` to `.env.local` and supply your own public project URL and publishable anonymous key. Never commit `.env.local` or any `service_role` key.

## Editorial & Technical Standards

1. **No Em Dashes in `src/`**: Use commas, colons, periods, or parentheses instead of Unicode em dashes (`—`). `npm test` enforces this rule automatically.
2. **Minimum Readable Typography**: Keep all visible UI text and diagram labels at `12.5px` or larger.
3. **2D SVG Diagrams Only**: Interactive diagrams belong in `src/components/illustrations/diagrams/` using shared primitives from `diagramKit.tsx`. Keep arrows unobstructed, labels readable (`IBM Plex Sans` + `JetBrains Mono`), and never invent container behavior.
4. **Preserve Route & Curriculum Integrity**: All 9 chapters (`chapter-01` .. `chapter-09`) and 74 lessons (`lesson-01` .. `lesson-74`) keep stable slugs and numeric order.
5. **Simulated vs Real Execution**: Browser tools are deterministic educational simulators. Keep clear notices distinguishing simulated output from a real local Docker Engine daemon.

## Running Quality Checks Before Opening a PR

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```
