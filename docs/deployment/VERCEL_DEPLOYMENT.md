# Vercel Deployment Guide (Primary Recommended Host)

DockerLearn is a static-first React + Vite + TypeScript single-page application enhanced at build time by `scripts/postbuild-seo.mjs` (generating route HTML shells, OpenGraph tags, structured JSON-LD, and `sitemap.xml`).

## 1. Architecture & Routing

The repository includes `vercel.json`:

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

- All static assets (`/assets/*`, pre-rendered SEO route files in `dist/`) are served directly at the edge.
- Client routes fallback cleanly to `/index.html`.
- No backend runtime, SSR server, or Docker host is required on Vercel.

## 2. Connecting Repository to Vercel (Git Integration)

We recommend Vercel's native GitHub Integration for automated Pull Request previews and `main` production deployments, while `.github/workflows/ci.yml` runs independent validation (`typecheck`, unit tests, build, and Playwright smoke tests) without competing deployments.

1. Open [Vercel Dashboard](https://vercel.com/new) and import your GitHub repository (`balakumaranbala2112/dockerlearn` or your fork).
2. Configure Build & Output settings:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm ci`
   - **Node.js Version**: `22.x`
3. Add Environment Variables under **Project Settings -> Environment Variables**:
   - `VITE_PUBLIC_SITE_URL` (e.g. `https://dockerlearn.example.com` or your `.vercel.app` URL)
   - `VITE_SUPABASE_URL` *(Optional: only if enabling cloud progress sync & profiles)*
   - `VITE_SUPABASE_ANON_KEY` *(Optional: publishable Supabase anon key only)*
4. Deploy. Every push to `main` triggers an atomic immutable Vercel production deployment, and every PR automatically creates an isolated preview URL.

## 3. Verification After Deploy

1. Open `/` and confirm the interactive architecture diagram and dark/light toggle render with zero console errors.
2. Open `/sitemap.xml` and `/robots.txt` to verify public SEO metadata resolves with your `VITE_PUBLIC_SITE_URL`.
3. Deep-link directly to a nested URL such as `/docs/docker-networking/docker-dns-resolution` and reload (`F5`) to confirm SPA rewrites work cleanly.
4. Check `/projects?project=lab-04` and `/commands` to ensure lazy chunks and client PDF generation work properly.
