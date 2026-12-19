# Rollback & Recovery Playbook

## 1. Instant Production Rollback on Vercel

Because every Vercel deployment creates an immutable build artifact, restoring the last healthy release takes seconds without reverting Git commits first:

1. Open **Vercel Dashboard -> Project -> Deployments**.
2. Locate the previous **Ready (Production)** deployment before the regression.
3. Click the three-dot menu -> **Instant Rollback** (or **Promote to Production**).
4. Verify `/`, `/docs`, `/projects`, `/commands`, and `/sitemap.xml` respond HTTP `200`, and `/assets/nonexistent.js` responds HTTP `404`.

## 2. Docker Image Tag Rollback (Self-Hosted Nginx)

If hosting via the `Dockerfile` (`nginxinc/nginx-unprivileged` on port `8080`):

1. Always tag releases immutably (for example `dockerlearn:1.4.2`, never `:latest`).
2. To roll back, update your Compose image tag or run command back to the previous verified digest/tag:

```bash
docker rm -f dockerlearn-web
docker run -d --name dockerlearn-web -p 8080:8080 dockerlearn:<previous-good-tag>
curl -sfI http://127.0.0.1:8080/
```

## 3. Git Revert Rollback (Source Alignment)

After stabilizing production via Instant Rollback or container tag swap, revert the faulty commit on `main` so CI and future PRs stay consistent:

```bash
git checkout main
git pull origin main
git revert <bad-commit-sha>
git push origin main
```

## 4. Supabase Schema or Progress Recovery

- Learners using offline/anonymous browser storage retain all lesson completions, bookmarks, project steps, and chapter tests in `localStorage` (`dockerlearn-progress`) and can back up or restore anytime from `/progress` using **Export Progress JSON** / **Import Progress JSON**.
- For cloud-synced accounts, handle Supabase schema migrations forward-only (`002_*.sql`, never modifying `001_initial_schema.sql`) and run `SUPABASE_TEST_URL=... SUPABASE_TEST_ANON_KEY=... node scripts/verify-rls.mjs` to confirm RLS protection stays active.
