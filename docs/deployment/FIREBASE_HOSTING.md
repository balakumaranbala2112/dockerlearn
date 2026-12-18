# Firebase Hosting Guide (Alternative Static Host)

If you prefer Google Firebase Hosting over Vercel, DockerLearn builds cleanly into a static `dist/` folder ready for `firebase deploy`.

## 1. Prerequisites

- Firebase CLI installed locally: `npm install -g firebase-tools`
- Authenticated Firebase account: `firebase login`

## 2. Example `firebase.json` Configuration

Create or initialize `firebase.json` in the project root with SPA rewrite rules matching `vercel.json`:

```json
{
  "hosting": {
    "public": "dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ],
    "headers": [
      {
        "source": "/assets/**",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      }
    ]
  }
}
```

## 3. Build and Deploy

```bash
export VITE_PUBLIC_SITE_URL="https://your-project.web.app"
npm ci
npm run typecheck
npm test
npm run build
firebase deploy --only hosting
```

## 4. Notes & Parity Differences

- Ensure `VITE_PUBLIC_SITE_URL` matches your custom Firebase domain (`web.app` or custom domain) **before** running `npm run build`, because `scripts/postbuild-seo.mjs` bakes canonical URLs and `sitemap.xml` during the Vite build step.
- Do not maintain simultaneous auto-deploy GitHub workflows to both Vercel and Firebase on the same branch unless intentionally mirroring hosts.
