# Environment Variables Reference

All browser-visible Vite variables are embedded at build time and prefixed with `VITE_`.
Never store private API secrets, database connection passwords, or Supabase `service_role` keys inside frontend `.env` files or Git.

| Variable | Required | Used Where | Description & Example |
| --- | --- | --- | --- |
| `VITE_PUBLIC_SITE_URL` | Recommended for Prod | `src/config/site.ts`, `scripts/postbuild-seo.mjs` | Public origin without trailing slash (`https://dockerlearn.vercel.app`). Used for canonical links, OpenGraph tags, JSON-LD schemas, `sitemap.xml`, and shareable profile URLs. |
| `VITE_SUPABASE_URL` | Optional | `src/lib/supabase.ts` | Supabase Project URL (`https://<project-ref>.supabase.co`). If omitted, cloud auth & sync stay disabled cleanly without breaking local learning progress. |
| `VITE_SUPABASE_ANON_KEY` | Optional | `src/lib/supabase.ts` | Public publishable Supabase `anon` key enforced strictly via PostgreSQL Row Level Security (RLS). |

## Security Rules

1. Add `.env`, `.env.local`, and `.env.*.local` to `.gitignore` cleanly.
2. Notice the public site **never** executes real `docker` CLI commands on a server; the terminal and visualizers simulate container mechanics strictly in TypeScript inside the browser.
3. Rotate keys immediately in Supabase Dashboard if a privileged key is ever exposed externally.
