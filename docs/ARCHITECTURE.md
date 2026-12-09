# Architecture decisions

Short ADR-style records. Add a new entry rather than rewriting old ones.

## ADR-001 Framework: Next.js 16 App Router with Cache Components

- Next.js 16.5, React 19, TypeScript strict, `src/` layout, `@/*` alias.
- `cacheComponents` + `partialPrefetching` are enabled (framework default for new apps). Consequences:
  data is dynamic by default; cache explicitly with `"use cache"`. Route handlers that read request
  state call `await connection()`. The `runtime`, `dynamic` and `revalidate` segment exports are not
  supported.
- Route protection will use `src/proxy.ts` (`middleware` is deprecated in v16).
- Bundled docs at `node_modules/next/dist/docs/` are the source of truth for API changes.

## ADR-002 Styling: Tailwind v4 tokens + shadcn/ui source components

- All colours, radii and shadows are CSS variables in `src/app/globals.css`, mapped into Tailwind via
  `@theme inline`. Components never use raw colour values.
- shadcn/ui components live in `src/components/ui` and are owned code, built on the unified
  `radix-ui` package. See `docs/DESIGN_SYSTEM.md`.

## ADR-003 Configuration: validated, lazy, integration-optional

- `src/lib/env/schema.ts` defines zod schemas; `public.ts` (browser-safe) and `server.ts`
  (`server-only`, validated on first use).
- Every integration is optional at boot so the app stays deployable phase by phase. Features check
  `integrationStatus()` and fail with an understandable message.
- `AI_PROVIDER=mock` is the development default and is **refused in production** unless
  `AI_ALLOW_MOCK_IN_PRODUCTION=true`. Mock output will always be labelled in the UI and stored with
  `provider = 'mock'`; it is never presented as live AI.
- Validation errors list variable names only, never values.

## ADR-004 Backend: Supabase (Postgres, Auth, Storage) with RLS everywhere (Phase 2)

- Users act through the anon key + their session; RLS restricts every user table to
  `auth.uid() = user_id`.
- The service-role key is used only in trusted server contexts (job runner, Paystack webhook) and
  never imported by client code.
- Uploads go to a private bucket; the browser receives short-lived signed URLs only.

## ADR-005 AI: separate, schema-validated services behind a provider interface (Phase 5+)

- One service per responsibility: analysis, component identification, construction planning, tool
  selection, tutorial generation, tutorial validation, visual asset spec generation, tutoring,
  screenshot feedback. Each has its own prompt, zod output schema and confidence/uncertainty fields.
- Default live provider: Anthropic Claude (multimodal). Model IDs are env-configurable
  (`AI_MODEL_REASONING`, `AI_MODEL_FAST`).
- Long-running work (analysis → plan → tutorial) runs as persisted jobs; the UI polls job status
  and shows loading / success / failure / retry states.
- Every call records tokens and estimated cost in `usage_records`.

## ADR-006 Visual teaching: deterministic SVG from a typed diagram spec (Phase 8)

- _Superseded in part by ADR-015:_ the diagram spec is built by our own code from the analysis
  and plan rather than emitted by the AI. Our renderer turns it into SVG. This keeps visuals accurate, accessible (`<title>`), themeable and
  cheap, and avoids fabricated "screenshots" of Illustrator.

## ADR-007 Payments: Paystack, prices in Paystack plans (Phase 13)

- Plan codes come from env; prices are fetched from Paystack, never hardcoded.
- Webhooks verified with HMAC-SHA512 of the raw body using the secret key; entitlements enforced
  server-side from the `subscriptions` table.

## ADR-008 Auth flow under Cache Components (Phase 2)

- `src/proxy.ts` → `lib/supabase/proxy.ts` refreshes the Supabase session on every request
  (`getClaims()`, which verifies the JWT) and does optimistic redirects: signed-out users are sent
  from protected prefixes (`lib/routes.ts`) to `/login?next=…`; signed-in users skip `/login` and
  `/register`.
- The proxy is only the first gate. `lib/auth/session.ts` is the data access layer: every protected
  page and server action calls `requireUser()` / `requireOnboardedUser()` itself.
- With Cache Components, anything reading cookies or `searchParams` sits inside `<Suspense>`, so
  page shells stay static and the user-specific parts stream in.
- Post-login redirects go through `safeNextPath()` (same-origin relative paths only).
- Sign-up and password reset return the same response whether or not an email is registered, so
  accounts can't be discovered through these forms.
- Email links land on `/auth/confirm`, which supports both the `token_hash` and PKCE `code` flows.

## ADR-009 Data ownership enforced in the schema (Phase 2)

- Every user-owned table has `user_id`. Child tables reference parents with composite foreign keys
  `(parent_id, user_id) → parent(id, user_id)`, so a row can never point at another user's parent,
  even from service-role code.
- RLS restricts reads to `user_id = auth.uid()`. Default Supabase grants are revoked and replaced
  with column-level grants: users can edit only fields they author (profile fields, project title,
  analysis corrections, progress). Server-owned columns (`status`, `is_mock`, AI results, billing,
  usage) are written only by the service role.
- AI-produced rows, tutor messages, usage records and subscriptions are inserted by trusted server
  code after entitlement checks, never directly by the browser.
- `ai_training_consent` defaults to `false`; changing it records `consent_updated_at`.

## ADR-010 Upload pipeline: direct-to-storage, then validate and normalise (Phase 3)

1. `POST /api/projects/:id/uploads` checks ownership, size (≤15 MB), extension and the image limit
   (5 per project), then returns a one-time signed upload URL for
   `<user>/<project>/incoming/<uuid>`.
2. The browser PUTs the file straight to private storage (progress shown). This avoids serverless
   request-body limits (~4.5 MB on Vercel) for 15 MB files.
3. `POST /api/projects/:id/assets` downloads the raw file and:
   - detects the real type from **magic bytes** (name and MIME are ignored);
   - JPG/PNG/WEBP: applies EXIF orientation, **strips all metadata** (GPS etc.), caps at 4096px,
     refuses images over 60 MP (decompression bombs);
   - SVG: refuses entity declarations (XXE), sanitises with DOMPurify (no scripts, event handlers,
     foreignObject, external `href`/`url()`/`@import`), then rasterises with librsvg;
   - PDF: renders page 1 with pdf.js (no fonts or resources fetched); password-protected PDFs get
     a clear message;
   - writes `source` (normalised full-res), `working.webp` (≤2048px, crop/rotation applied; used
     for display and AI analysis), `thumb.webp`, and the sanitised SVG when relevant;
   - **always deletes the raw upload**, whether processing succeeded or failed.
4. Crop/rotate (`PATCH …/assets/:assetId`) re-derives `working` and `thumb` from `source`
   server-side; the browser only sends a rectangle and a 0/90/180/270 rotation.

The browser only ever receives short-lived signed URLs (1 hour), never storage paths. All
state-changing API routes require a same-origin `Origin` header and a JSON content type (CSRF
protection) and return friendly, non-leaking error messages. Upload logic depends on
`ObjectStorage` and `AssetRepository` interfaces, so it is tested without Supabase.

## ADR-011 Illustrator knowledge base: typed code as source of truth (Phase 4)

Tool knowledge is authored as typed, zod-validated TypeScript in `src/lib/illustrator/tools/`
(one file per category), not edited in the database. Reasons: it is reviewed in pull requests,
validated in CI (schema, unique slugs and aliases, valid cross-references, Mac/Windows modifier
names), versioned with the code that renders it, and available at build time so the Learning
Library is prerendered with no database round trip.

- `knowledge.ts` is the lookup service: `getTool`, `searchTools`, `resolveTool` (maps AI
  wording such as "Ellipse Tool (L)" or "Pathfinder > Unite" to an entry, returning `null`
  rather than guessing), `toolForLearner` (OS-specific shortcuts, version notes and availability
  from the learner's profile) and `toolCatalogForPrompt` (stable, cache-friendly list for AI
  prompts). Tutorial generation (Phase 7) must take shortcuts and locations from here, not
  from model output.
- The `illustrator_tools` table mirrors the code (migration 0007 adds `kind`, `difficulty`,
  `aliases`, full `data` JSON and `content_version`) so `tutorial_steps.tool_slug` has a real
  foreign key. `npm run kb:seed` regenerates `supabase/seed/illustrator_tools.sql`, which embeds
  the rows as one JSON literal expanded with `jsonb_populate_recordset` (no string-built SQL);
  a unit test fails if it is stale. `npm run kb:sync` upserts the same rows with the service
  role. Removed entries are not deleted from the table, because steps may reference them.
- Version handling: entries carry `since` (first release year) and `versionNotes` with year
  ranges. Onboarding answers map to ranges ("older" = ≤2022, "newer" = ≥2027, "unsure" = show
  every note), so the UI says "available", "check your version" or "not in your version".
- Facts that need checking against a current release carry a `reviewNote`, which is never
  shown to learners.

## ADR-012 Design analysis as a tracked job with structured output (Phase 5)

Analysis runs as a row in `design_analyses`, not inside a long request the browser waits on.

- **Flow.** `POST /api/projects/:id/analysis` checks ownership, the per-project daily limit
  and that a main reference exists, inserts a `queued` row (provider, model, `is_mock`, the
  asset and its fingerprint), sets the project to `analysing` and returns 202. The job runs in
  `after()`; the page polls `GET` every 2.5 s. A partial unique index allows one queued/running
  job per project, so double clicks and second tabs get the existing job. The worker claims the
  row atomically (`queued` → `running`), so it runs once. Jobs stuck for 10 minutes are
  failed on the next read. Image edits are refused (409 `busy`) while a job runs.
- **Provider abstraction.** `AnalysisProvider` has a live Claude implementation and a mock.
  The mock is chosen whenever `AI_PROVIDER` is not `anthropic` or no key is set. Its output is
  marked `is_mock` in storage, every text field carries "[Mock — not AI]", confidences are 0,
  and the UI shows a warning banner. Only the palette is real (measured from pixels).
- **Structured output.** The live provider streams one request with a JSON-schema output
  format generated from zod, so the response always parses. Constraints the API cannot enforce
  are moved into descriptions by the SDK, so the model-facing schema is lenient and
  `normaliseAnalysis` clamps, deduplicates and validates into the strict stored schema
  (`ANALYSIS_SCHEMA_VERSION`). Invalid output is retried once; refusals, truncation, rate
  limits and outages map to `AiError` codes with learner-friendly messages.
- **Confidence and uncertainty.** Every component has a 0–1 confidence and an optional
  uncertainty note; the analysis has overall confidence and a list of open questions. The UI
  shows these as "Confident / Fairly sure / Unsure" and tells learners they can correct it.
- **Images.** We resize the working image ourselves to exactly the size the API would use
  (long edge ≤ 2576 px, ≤ 4784 visual tokens), so the pixel boxes the model returns match the
  image we hold; we normalise them to 0–1. Metadata is stripped. Uploads are never used for
  training.
- **Prompt safety.** The system prompt is static (cache-friendly). Project title, notes and
  any text in the image are treated as data inside `<learner_context>`, not instructions.
- **Cost tracking.** Every call, including failed ones, records tokens and an estimated USD
  cost in `usage_records` (`design_analysis`), per model actually served (fallbacks included).
  Prices live in `src/lib/ai/pricing.ts`; unknown models record a null cost.

## ADR-013 Learner review and construction planning (Phase 6)

- **Review is stored next to the AI's output, never over it.** `design_analyses.result` stays
  exactly as the AI produced it. The learner's version is stored in `user_corrections` as
  `{ schemaVersion, analysis, notes, editedAt }`. Later stages use `effectiveAnalysis()`: the
  learner's version if there is one. The review screen sends only editable fields (names,
  shapes, counts, colours, text, notes, added or removed parts); boxes, layers and confidence
  are copied from the stored analysis by `applyReview`, so the browser can't change them.
  Because the `user_corrections` column is user-writable (ADR-009), it is re-validated with
  zod on every read and ignored if invalid. Parts the learner adds have `box: null` and
  `userAdded: true`; edited parts get `userEdited: true` and confidence 1.
- **Confirming starts a plan.** `POST /plan` saves the review, sets `confirmed_at` and queues a
  `construction_plans` job, using the same lifecycle as analysis (one active job per project
  through a partial unique index, atomic claim, `after()` runner, 10-minute stale expiry,
  5 per project per day, project status `generating` → `planned`). Images and the analysis are
  locked while a plan runs; editing the review afterwards clears the confirmation and returns
  the project to `analysed`.
- **Outdated detection by content.** A plan stores `analysis_fingerprint` = analysis id plus a
  hash of the review's content (keys sorted, because `jsonb` reorders them). A plan is shown
  as outdated when the current fingerprint differs. A job whose review changed while queued
  fails rather than planning from stale data.
- **Tools come from the knowledge base, checked twice.** The tool catalogue is part of the
  static system prompt, and the model names tools by slug. `buildPlan` resolves every tool with
  `resolveTool`, rejects unknown tools and tools missing from the learner's Illustrator version,
  drops invalid alternatives and unknown part ids, enforces size limits (12 stages, 10
  operations per stage, 60 in total) and warns about parts no step builds. Rejected plans are
  retried once, with the validator's problems sent back to the model; a second rejection fails
  the job with a learner-facing message. (Building this exposed that `resolveTool` couldn't
  match hyphenated slugs such as `shape-builder`; slugs now resolve directly.)
- **Shared Claude call.** `src/lib/ai/anthropic.ts` holds the streamed structured-output
  request, usage accounting (fallbacks included) and error mapping. Each feature supplies its
  own learner-facing wording.
- **Mock planner.** Without an AI key, a fixed-rule planner (one standard tool per shape type,
  back to front) produces plans labelled "[Mock — not AI]", stored with `is_mock`, recorded at
  zero cost, shown under a "Mock plan" banner, and passed through the same validator.
- **Tool details for the learner** (name, shortcut for their OS, version availability, library
  link) are computed on the server from the profile and passed to the plan view as a small map,
  so the browser doesn't load the knowledge base.

## ADR-014 Tutorial generation and validation (Phase 7)

- **Written from the plan, not from scratch.** A tutorial is a job (`tutorials`, same lifecycle
  as analysis and planning: one active per project, atomic claim, `after()` runner, 10-minute
  stale expiry, 5 per project per day, project status `generating` → `ready`). It needs the
  latest succeeded plan that is not outdated, and stores `plan_id`, a snapshot of the plan and
  the learner (skill, OS, Illustrator version). A tutorial is shown as outdated when a newer
  plan exists or the plan itself is outdated; a job whose review changed after the plan was made
  fails rather than writing from stale data.
- **The validator ties every step to the plan.** The model lists the plan operations each step
  teaches. `buildTutorial` requires every operation to be taught, in plan order; each step's
  main tool must be used by its operations; every tool (step and instruction) must exist in the
  knowledge base and the learner's version; every step needs instructions and a success check.
  Part ids, stage and tools used are derived from the plan, not trusted from the model.
  Difficulty, skills and artboard come from the plan. Rejected tutorials are retried once with
  the problems sent back.
- **Shortcuts and locations never come from the model.** The prompt asks the model not to
  write tool shortcuts or menu paths; the app shows them from the knowledge base, for the OS and
  version the tutorial was written for. As a second check, `checkShortcutClaims` finds
  "Tool name (keys)" patterns in all generated text and rejects shortcuts that don't match the
  knowledge base (order- and spelling-insensitive; overlapping names resolve to the longest).
- **Stored atomically.** `complete_tutorial(id, tutorial, steps)` (security invoker, executable
  by `service_role` only) marks a _running_ job succeeded and replaces its steps in one
  transaction, so a learner never sees a half-written tutorial, and a job that expired meanwhile
  can't be completed. Step content (instructions, settings, tips, mistakes, troubleshooting,
  success criteria, minutes, tools) is a versioned jsonb document validated with zod on read.
- **Cross-job locks.** `generating` now means "a plan or a tutorial is being made". While it
  holds, images, re-analysis, review edits and new plans are refused. Editing the review after a
  tutorial exists returns the project to `analysed`.
- **Mock writer.** Without an AI key, a fixed-wording writer turns each plan operation into a
  step, labelled "[Mock — not AI]", stored with `is_mock`, shown under a "Mock tutorial" banner,
  recorded at zero cost and passed through the same validator.
- **One call.** The tutorial is written in a single structured-output call (effort medium) to
  fit the 300 s route limit; per-stage generation is the documented fallback if live testing
  shows timeouts or truncation.

## ADR-015 Step diagrams: composed in code, rendered as SVG (Phase 8)

- **No AI in the diagrams.** ADR-006 planned for the model to emit a diagram spec. Everything a
  diagram needs is already validated data: part boxes and colours from the analysis (as the
  learner confirmed it), what each step builds from the plan's operations, and tool names,
  shortcuts, menus and key tips from the knowledge base. `composeStepVisuals` builds the spec
  deterministically, so a diagram can't show a tool, shortcut or shape that isn't real. It costs
  no tokens, and it gives the same result every time.
- **The DSL** (`src/lib/visuals/schema.ts`, versioned) is a list of up to 8 frames. A frame is
  either a _tool card_ (name, the learner's shortcut, menu path, toolbar nesting, a key tip) or a
  _canvas_ (artboard aspect ratio, shapes in 0–1 coordinates, annotations: cursor, arrow,
  keycap, colour swatch, label, highlight). Values are numbers, enums, `#RRGGBB` colours and
  short text only.
- **Frames per step:** the tool card; for steps that draw with a basic shape tool, click →
  drag (dashed preview, Shift keycap when the part is even) → let go (Illustrator's default
  white fill and black stroke); then before/after, with the step's parts highlighted and colour
  steps showing the swatch. Parts track a state across steps (absent → drawn → finished), so a
  part appears in its default style until its colour step, or finished straight away when the
  plan never recolours it. Setup steps show the artboard size.
- **Rendering.** `DiagramSvg` is a pure component: it builds every element and path from
  numbers, React escapes all text, and there are no `href`, `foreignObject` or event attributes.
  It has `role="img"`, an accessible name and a generated `<desc>`. Theme colours are passed in
  (CSS tokens by default), so the same renderer can serve PDF export in Phase 12. Accent marks
  get a white halo so they read on any artwork colour. Every frame carries the line "Simplified
  diagram … not a screenshot of Illustrator".
- **Storage.** Diagrams are composed when a tutorial completes and saved in
  `tutorial_steps.visual` by `complete_tutorial()`, in the same transaction. A problem while
  composing leaves that step without a picture rather than failing the job; on read, a visual
  that fails the schema is ignored.
