# DockerLearn

> **Understand Docker Visually. Master It Practically.**

DockerLearn is a frontend-first interactive Docker learning and technical documentation platform covering container fundamentals, image layering, kernel isolation, networking, persistent storage, Docker Compose, security hardening, and production deployment.

## Curriculum Scope

- **9 Chapters** (`01`–`09`)
- **74 Primary Topics** with MDX lessons, interactive diagrams, CLI examples, and Knowledge Checks
- **Visual Architecture Lab** powered by `@xyflow/react` and custom interactive layered diagrams
- **Docker Command Reference** across 8 CLI categories
- **8 Practical Projects** from Nginx basics to AWS EC2 production deployment
- **LocalStorage Progress Tracking** for lesson completion, bookmarks, recent history, and quiz mastery

## Tech Stack

- **Frontend**: React 19, Vite, TypeScript
- **Styling**: Tailwind CSS v4, Radix UI primitives, Lucide React
- **Diagrams & Animation**: `@xyflow/react`, custom SVG/React layered diagrams, Framer Motion
- **Content & Highlighting**: `@mdx-js/rollup`, `@mdx-js/react`, Shiki
- **Routing & State**: React Router, Zustand (`persist` middleware)

## Local Development

```bash
npm install
npm run dev
```

## Verification & Production Build

```bash
# TypeScript check
npm run typecheck

# Curriculum & link integrity test
npm test

# Production build (outputs to dist/)
npm run build

# Preview production bundle locally
npm run preview
```

## Deployment

- **Static Hosts (Vercel / Netlify / Cloudflare Pages)**: Configured via `vercel.json` and `public/_redirects` for client-side SPA routing. Build command: `npm run build`, output directory: `dist`.
- **Docker Container**: Multi-stage build included in `Dockerfile` and `nginx.conf`:

```bash
docker build -t dockerlearn:1.0.0 .
docker run -d --name dockerlearn -p 8080:80 dockerlearn:1.0.0
```
