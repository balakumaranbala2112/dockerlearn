## Summary

Describe what changed and why.

## Related Issue

- Closes #

## Verification Checklist

- [ ] `npm run typecheck` passes with zero errors
- [ ] `npm test` passes (`tests/verify-platform.mjs` — zero em dashes, valid routes, all 74 lessons & 16 SVGs verified)
- [ ] `npm run build` succeeds (including `scripts/postbuild-seo.mjs` sitemap & prerender output)
- [ ] Checked layout at mobile (`375px`), tablet (`768px`), and desktop (`1366px+`) in light & dark themes
- [ ] No secrets, `.env.local`, or `service_role` keys committed
