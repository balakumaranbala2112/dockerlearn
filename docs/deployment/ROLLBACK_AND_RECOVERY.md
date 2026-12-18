# Rollback & Recovery Playbook

## 1. Instant Production Rollback on Vercel

Because every Vercel deployment creates an immutable build artifact, restoring the last healthy release takes seconds without reverting Git commits first:

1. Open **Vercel Dashboard -> Project -> Deployments**.
2. Locate the previous **Ready (Production)** deployment before the regression.
3. Click the three-dot menu -> **Instant Rollback** (or **Promote to Production**).
4. Verify `/`, `/docs`, `/projects`, `/commands`, and `/sitemap.xml` respond HTTP 200.

## 2. Git Revert Rollback (Source Alignment)

After stabilizing production via Instant Rollback, revert the faulty commit on `main` so CI and future PRs stay consistent:

```bash
git checkout main
git pull origin main
git revert <bad-commit-sha>
git push origin main
```

## 3. Supabase Schema or Progress Recovery

- Learners using offline/anonymous browser storage retain all lesson completions, bookmarks, project steps, and chapter tests in `localStorage` (`dockerlearn-progress`) and can back up or restore anytime from `/progress` using **Export Progress JSON** / **Import Progress JSON**.
- For cloud-synced accounts, handle Supabase schema migrations forward-only with tested SQL scripts and confirm Row Level Security (RLS) policies remain enabled before deploying frontend changes.
