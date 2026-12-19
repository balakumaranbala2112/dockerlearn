# Production Launch Checklist

Use this checklist before directing public traffic to a production deployment of DockerLearn.

## 1. Domain, HTTPS & Host Environment Variables

- [ ] Set your custom domain (or `.vercel.app` domain) in the hosting dashboard and confirm HTTPS TLS certificate issuance succeeds.
- [ ] Set `VITE_PUBLIC_SITE_URL` in the Vercel/build environment to match the exact canonical `https://...` origin (no trailing slash).
- [ ] If using Supabase authentication and cloud progress sync, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (never set `service_role` in client env vars).
- [ ] Trigger a clean production build after setting `VITE_*` variables so Vite and `scripts/postbuild-seo.mjs` bake the right canonical URLs, `sitemap.xml`, `robots.txt`, and `og:image`.

## 2. Supabase Authentication & Database Security (If Enabled)

- [ ] Confirm `supabase/migrations/001_initial_schema.sql` has been applied and RLS is enabled on all 7 tables.
- [ ] In **Supabase -> Authentication -> URL Configuration**, set **Site URL** to `https://your-domain.example.com` and add Redirect URLs:
  - `https://your-domain.example.com/profile`
  - `https://your-domain.example.com/reset-password`
- [ ] Configure custom SMTP settings under **Supabase -> Authentication -> Emails** (built-in email rate limits are meant for development only).
- [ ] Verify anonymous RLS boundaries with `SUPABASE_TEST_URL=... SUPABASE_TEST_ANON_KEY=... node scripts/verify-rls.mjs`.

## 3. Security Headers, Routing & Smoke Checks

- [ ] Verify headers on `https://your-domain.example.com/` (`curl -sI https://your-domain.example.com/`): `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
- [ ] Confirm deep links (`/projects/nginx`, `/docs/why-docker-exists/container-vs-vm`) load HTTP `200` on hard refresh with zero console errors or CSP violations.
- [ ] Confirm `/does-not-exist` renders the `NotFoundPage` view (`noindex, nofollow`) and `/assets/does-not-exist.js` returns HTTP `404`.
- [ ] Submit `https://your-domain.example.com/sitemap.xml` to Google Search Console and verify `robots.txt`.
