# Vercel Deployment Guide (Primary Recommended Host)

DockerLearn is a static-first React + Vite + TypeScript single-page application enhanced at build time by `scripts/postbuild-seo.mjs` (generating route HTML shells, OpenGraph tags, structured JSON-LD, `robots.txt`, and `sitemap.xml`). Vercel is the primary static host; `public/_redirects` was removed to avoid dual-host rewrite ambiguity.

## 1. Architecture, Security Headers & Routing

The repository includes `vercel.json`:

- **Static Asset 404 Preservation**: The SPA rewrite (`"/((?!assets/|.*\\..*).*)" -> "/index.html"`) routes extensionless app paths to `/index.html` while allowing missing `/assets/*.js` or static files to return HTTP `404` cleanly instead of corrupting stale tabs with `200 text/html`.
- **Caching**: `/assets/*` uses `public, max-age=31536000, immutable`; `index.html`, `sitemap.xml`, and `robots.txt` use `no-cache`.
- **Security Headers**: Enforces `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: DENY`, and a strict `Content-Security-Policy` (`script-src 'self'` enabled via `/theme-init.js`).

## 2. Connecting Repository to Vercel (Git Integration)

We recommend Vercel's native GitHub Integration for automated Pull Request previews and `main` production deployments, while `.github/workflows/ci.yml` runs independent validation (`npm audit`, `typecheck`, unit tests, project lab checks, Docker image smoke verification, and Playwright smoke tests).

1. Open [Vercel Dashboard](https://vercel.com/new) and import `balakumaranbala2112/dockerlearn` (or your fork).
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

```bash
# 1. Verify HTTP 200 and production security headers
curl -sI https://your-domain.example.com/

# 2. Verify deep links return HTTP 200 and missing assets return HTTP 404
curl -s -o /dev/null -w "%{http_code}\n" https://your-domain.example.com/projects/nginx
curl -s -o /dev/null -w "%{http_code}\n" https://your-domain.example.com/assets/does-not-exist.js
```

Also open `/sitemap.xml` and `/robots.txt` to confirm your `VITE_PUBLIC_SITE_URL` matches the production domain.
