# Security Policy

## Reporting a Vulnerability

DockerLearn is a frontend-first educational documentation application with optional Supabase client-side authentication.

If you discover a security issue (for example XSS in Markdown/HTML rendering, unsafe external link handling, or credential leakage):

1. **Do not** open a public GitHub issue with exploit details.
2. Report it privately using GitHub Security Advisories on [`balakumaranbala2112/dockerlearn`](https://github.com/balakumaranbala2112/dockerlearn/security/advisories).

## Security Design Rules

- Never expose Supabase `service_role` keys or private API tokens in frontend code or `VITE_*` environment variables.
- Client-side progress sync relies strictly on authenticated Supabase RLS policies (`auth.uid() = id`).
- Simulated browser terminal commands execute against an in-memory TypeScript state machine (`src/lib/dockerSimulator.ts`) with no shell execution.
