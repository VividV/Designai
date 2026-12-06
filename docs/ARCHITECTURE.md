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

- The AI emits a constrained diagram spec (shapes, anchors, arrows, labels, before/after frames);
  our renderer turns it into SVG. This keeps visuals accurate, accessible (`<title>`), themeable and
  cheap, and avoids fabricated "screenshots" of Illustrator.

## ADR-007 Payments: Paystack, prices in Paystack plans (Phase 13)

- Plan codes come from env; prices are fetched from Paystack, never hardcoded.
- Webhooks verified with HMAC-SHA512 of the raw body using the secret key; entitlements enforced
  server-side from the `subscriptions` table.
