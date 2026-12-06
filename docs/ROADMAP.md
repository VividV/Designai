# DesignTutor AI — Development Roadmap

Status legend: ✅ done · 🟡 in progress · ⬜ not started

Each phase ends with: summary, files changed, tests run, fixes applied, remaining work.
The app must build (`npm run build`) and pass `npm run check` at the end of every phase.

| #   | Phase                            | Status | Key deliverables                                                                                                                                                                                              |
| --- | -------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Foundation & design system       | ✅     | Next.js 16 + TS, Tailwind v4 tokens, shadcn/ui primitives, env validation, `.env.example`, security headers, health endpoint, Vitest, landing page, docs                                                      |
| 2   | Auth, onboarding & database      | ⬜     | Supabase clients (server/browser/proxy), all migrations + RLS, register/login/logout/reset, `proxy.ts` route protection, onboarding (skill level, OS, Illustrator version)                                    |
| 3   | Dashboard, projects & upload     | ⬜     | App shell, dashboard, My Projects (search/organise/delete), upload flow (validation by magic bytes, Sharp preprocessing, SVG sanitisation, PDF first-page raster, crop/rotate), private storage + signed URLs |
| 4   | Illustrator knowledge base       | ⬜     | `illustrator_tools` seed (≥25 tools, version-aware), retrieval service, Learning Library screen                                                                                                               |
| 5   | AI image analysis                | ⬜     | Provider abstraction (live Claude + labelled mock), analysis + component identification services, zod schemas with confidence/uncertainty, job table + status polling, usage/cost tracking                    |
| 6   | Construction planning            | ⬜     | Planning + tool-selection services, analysis confirmation & correction screen                                                                                                                                 |
| 7   | Tutorial generation & validation | ⬜     | Tutorial generator, validator (schema + knowledge-base cross-check), safe retries, persisted `tutorials` / `tutorial_steps`                                                                                   |
| 8   | Visual demonstration engine      | ⬜     | Deterministic SVG renderer from a typed diagram DSL: annotated tool, before/after, sequential frames; viewer component                                                                                        |
| 9   | Tutorial workspace               | ⬜     | 3-pane desktop layout, mobile tabs, step navigation, completion, resume                                                                                                                                       |
| 10  | Contextual AI tutor              | ⬜     | Context assembly (design, tutorial, step, skill, version, history), streaming chat, conversation persistence                                                                                                  |
| 11  | Screenshot feedback              | ⬜     | Progress upload, comparison against expected result, structured feedback                                                                                                                                      |
| 12  | Progress tracking & PDF export   | ⬜     | Progress model, skills practised, completion screen, learning history, PDF export                                                                                                                             |
| 13  | Subscriptions                    | ⬜     | Plans/entitlements (server-enforced), usage limits, Paystack checkout, HMAC-verified webhooks, upgrade/cancel, billing + limit screens                                                                        |
| 14  | Testing, security & deployment   | ⬜     | RLS tests, 30-design evaluation library + rubric, rate limiting, CSP, Sentry, data deletion, Vercel deployment guide                                                                                          |

## Screens → phase map

| Screen                | Phase | Screen                      | Phase |
| --------------------- | ----- | --------------------------- | ----- |
| Landing               | 1 ✅  | Visual demonstration viewer | 8     |
| Registration / Login  | 2     | Contextual AI tutor         | 10    |
| Onboarding            | 2     | Screenshot feedback         | 11    |
| Dashboard             | 3     | Tutorial completion         | 12    |
| Design upload         | 3     | My Projects                 | 3, 12 |
| AI analysis           | 5     | Learning Library            | 4     |
| Analysis confirmation | 6     | Profile & settings          | 2, 14 |
| Tutorial workspace    | 9     | Subscription & billing      | 13    |
| Usage limit & upgrade | 13    |                             |       |

## Known gaps after Phase 2

- No live Supabase project yet: auth has been tested with unit tests (mocked Supabase client) and
  the schema with `npm run test:db` (real migrations on local PostgreSQL). A live sign-up → email
  confirmation → onboarding run is still needed once credentials exist (see
  `docs/SUPABASE_SETUP.md`).
- The dashboard shows profile details and an empty projects state; uploads and projects arrive in
  Phase 3.
- `src/lib/supabase/database.types.ts` is hand-written to match the migrations. Regenerate with
  `npm run db:types` once a project is linked.
- Account deletion and data export are Phase 14. App-level rate limiting is Phase 14; Supabase Auth
  applies its own rate limits to sign-in and email sending in the meantime.
- `/api/health` returns `503 misconfigured` in production builds until a live AI provider is
  configured (or `AI_ALLOW_MOCK_IN_PRODUCTION=true` for a labelled preview deploy). This is intended.
- shadcn/ui components were written by hand because the shadcn registry host is not reachable
  from the development environment; `components.json` is in place so `npx shadcn add` works later.
