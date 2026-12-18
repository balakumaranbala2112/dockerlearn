# GitHub Actions CI & Release Workflow Guide

## 1. Workflow Architecture (`.github/workflows/ci.yml`)

DockerLearn separates validation CI from hosting deployment so there are **no competing deployment triggers**:

- **GitHub Actions (`ci.yml`)**: Runs on every `pull_request` and push to `main`:
  1. `validate` job: `npm ci` -> `npm run typecheck` -> `npm test` (unit, curriculum integrity, em-dash, SVG, and cheat sheet checks) -> `npm run build` -> uploads `dist` artifact.
  2. `e2e` job: Downloads the verified `dist` artifact, installs Chromium for Playwright, and executes `npm run test:e2e`.
- **Vercel Native GitHub Integration**: Automatically builds Pull Request preview URLs and promotes `main` to production once checks pass.

## 2. Optional GitHub Branch Protection Settings

In **Repository Settings -> Branches -> Branch protection rules (`main`)**:
1. Enable **Require a pull request before merging**.
2. Enable **Require status checks to pass before merging**.
3. Require:
   - `Typecheck, Verify Gates & Production Build`
   - `Playwright Browser Smoke Suite`
4. Enable **Require branches to be up to date before merging**.

## 3. Preparing a GitHub Release

Use `.github/release.yml` for categorized auto-generated release notes:

```bash
# 1. Confirm main is green locally and in Actions
npm run typecheck && npm test && npm run build && npm run test:e2e

# 2. Update CHANGELOG.md date/version heading
# 3. Create an annotated tag only when ready to publish
git tag -a v1.0.0 -m "DockerLearn v1.0.0"
git push origin v1.0.0
```

Only create and push a tag or public GitHub Release after explicit maintainer approval.
