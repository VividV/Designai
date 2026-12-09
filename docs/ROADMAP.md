# DesignTutor AI — Development Roadmap

Status legend: ✅ done · 🟡 in progress · ⬜ not started

Each phase ends with: summary, files changed, tests run, fixes applied, remaining work.
The app must build (`npm run build`) and pass `npm run check` at the end of every phase.

| #   | Phase                            | Status | Key deliverables                                                                                                                                                                                              |
| --- | -------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Foundation & design system       | ✅     | Next.js 16 + TS, Tailwind v4 tokens, shadcn/ui primitives, env validation, `.env.example`, security headers, health endpoint, Vitest, landing page, docs                                                      |
| 2   | Auth, onboarding & database      | ✅     | Supabase clients (server/browser/proxy), all migrations + RLS, register/login/logout/reset, `proxy.ts` route protection, onboarding (skill level, OS, Illustrator version)                                    |
| 3   | Dashboard, projects & upload     | ✅     | App shell, dashboard, My Projects (search/organise/delete), upload flow (validation by magic bytes, Sharp preprocessing, SVG sanitisation, PDF first-page raster, crop/rotate), private storage + signed URLs |
| 4   | Illustrator knowledge base       | ✅     | 55 tools/panels/commands with Win+Mac shortcuts, locations, mistakes, version notes; `resolveTool` lookup + AI prompt catalogue; generated seed; Learning Library + tool pages                                |
| 5   | AI image analysis                | ✅     | Provider abstraction (live Claude + labelled mock), analysis + component identification services, zod schemas with confidence/uncertainty, job table + status polling, usage/cost tracking                    |
| 6   | Construction planning            | ✅     | Planning + tool-selection services, analysis confirmation & correction screen                                                                                                                                 |
| 7   | Tutorial generation & validation | ✅     | Tutorial generator, validator (schema + knowledge-base cross-check), safe retries, persisted `tutorials` / `tutorial_steps`                                                                                   |
| 8   | Visual demonstration engine      | ✅     | Deterministic SVG renderer from a typed diagram DSL: annotated tool, before/after, sequential frames; viewer component                                                                                        |
| 9   | Tutorial workspace               | ⬜     | 3-pane desktop layout, mobile tabs, step navigation, completion, resume                                                                                                                                       |
| 10  | Contextual AI tutor              | ⬜     | Context assembly (design, tutorial, step, skill, version, history), streaming chat, conversation persistence                                                                                                  |
| 11  | Screenshot feedback              | ⬜     | Progress upload, comparison against expected result, structured feedback                                                                                                                                      |
| 12  | Progress tracking & PDF export   | ⬜     | Progress model, skills practised, completion screen, learning history, PDF export                                                                                                                             |
| 13  | Subscriptions                    | ⬜     | Plans/entitlements (server-enforced), usage limits, Paystack checkout, HMAC-verified webhooks, upgrade/cancel, billing + limit screens                                                                        |
| 14  | Testing, security & deployment   | ⬜     | RLS tests, 30-design evaluation library + rubric, rate limiting, CSP, Sentry, data deletion, Vercel deployment guide                                                                                          |

## Screens → phase map

| Screen                | Phase | Screen                      | Phase    |
| --------------------- | ----- | --------------------------- | -------- |
| Landing               | 1 ✅  | Visual demonstration viewer | 8 ✅     |
| Registration / Login  | 2 ✅  | Contextual AI tutor         | 10       |
| Onboarding            | 2 ✅  | Screenshot feedback         | 11       |
| Dashboard             | 3 ✅  | Tutorial completion         | 12       |
| Design upload         | 3 ✅  | My Projects                 | 3 ✅, 12 |
| AI analysis           | 5 ✅  | Learning Library            | 4 ✅     |
| Analysis confirmation | 6 ✅  | Profile & settings          | 2 ✅, 14 |
| Tutorial workspace    | 9     | Subscription & billing      | 13       |
| Usage limit & upgrade | 13    | Tutorial (read-only view)   | 7 ✅     |

## Known gaps after Phase 8

- **No live Supabase project yet.** Upload processing is tested end to end against in-memory
  storage, and under a production build; the database rules with `npm run test:db`. The
  browser → signed URL → Supabase Storage step and auth still need one live run (see
  `docs/SUPABASE_SETUP.md`).
- Raw uploads that are never finalised (user closes the tab mid-upload) stay in
  `<user>/<project>/incoming/` until a cleanup job runs. Scheduled cleanup is Phase 14.
- **Live Claude analysis, planning and tutorial writing have not run end to end yet.** All three providers are tested
  with a fake client (request shape, refusals, truncation, invalid output, error mapping,
  usage). Set `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY`, then analyse, plan and write
  tutorials for a few designs to check box placement, tool choices and wording before launch.
- Jobs run in `after()` on the request that started them (up to 300 s). If the instance dies
  mid-job, the row is marked failed after 10 minutes and the learner can retry; there is no
  durable queue. Revisit if analysis times grow or retries become common.
- Analysis, planning and tutorial writing are each limited to 5 runs per project per day (cost guard).
  Plan-based limits arrive in Phase 13.
- If the API serves a request from a fallback model with a smaller image limit, that model
  sees a downscaled image and its pixel boxes may be on a different scale. The served model is
  recorded; check box placement on fallback-served analyses during the live test.
- The review screen edits names, shapes, counts, colours, text and notes, and can add or remove
  parts. It can't move or re-draw a part's outline on the image, reorder parts or merge two
  parts into one; learners can describe those in the notes for the plan.
- If a re-analysis fails after a plan exists, the project keeps its earlier plan and the plan
  page shows it as outdated; the learner re-analyses or re-confirms.
- **Tutorials are written in one model call** (effort medium, 4-minute timeout, one corrected
  retry) to fit the 300 s route limit. A very large plan (60 operations) may be slow or hit the
  output limit; if live testing shows timeouts or truncation, switch to writing one stage per
  call and merging. Failures are stored with a learner-facing message and can be retried.
- The tutorial page is a read-only list of every step. Step-by-step navigation, completion and
  resume are Phase 9.
- The shortcut checker catches shortcuts written next to a tool's name ("Rectangle Tool (R)").
  A shortcut mentioned without a tool name next to it ("press R") is not checked; the prompt
  tells the model not to write tool shortcuts at all, and the app shows them from the
  knowledge base instead.
- **Diagrams are simplified.** They are drawn from the analysis's part boxes and colours: free-form
  parts appear as smooth stand-in outlines, repeated parts (count > 1) appear once, and parts the
  learner added on the review screen (no box) aren't drawn. Click-drag frames are shown for the
  basic shape tools only; Pen, Shape Builder, Pathfinder and transform steps get the tool card and
  before/after frames. Tutorials written before Phase 8 have no diagrams until rewritten.
- Tutorial steps reference tools by slug with a foreign key to `illustrator_tools`, so the
  knowledge base must be loaded (`npm run kb:sync`) before the first tutorial is written, or
  completing it fails (the job is marked failed, nothing partial is stored).
- Resume tutorial and PDF export on project cards arrive with Phases 9 and 12.
- My Projects lists up to 200 projects per view (no pagination yet).
- Free/Pro limits on projects and uploads are enforced in Phase 13; today the only limit is
  5 images per project.
- `src/lib/supabase/database.types.ts` is hand-written; regenerate with `npm run db:types` once a
  project is linked.
- Account deletion, data export, app-level rate limiting and a Content-Security-Policy are Phase 14.
- `/api/health` returns `503 misconfigured` in production builds until a live AI provider is
  configured (or `AI_ALLOW_MOCK_IN_PRODUCTION=true` for a labelled preview deploy). Intended.
- shadcn/ui components are hand-written (registry host unreachable here); `components.json` is set.
- **Knowledge base accuracy.** Shortcuts and menu paths follow Illustrator 2023–2026 defaults.
  Entries with a `reviewNote` (e.g. Curvature Tool toolbar grouping, Drop Shadow's Stylize
  submenu) should be checked against the current release; custom keyboard sets will differ.
  The library is English-only and uses lucide icons as visual identifiers, not Adobe's icons.
- The knowledge base must be loaded into a live project with `npm run kb:sync` (or by running
  `supabase/seed/illustrator_tools.sql`) after migrations; the app itself reads from code.
