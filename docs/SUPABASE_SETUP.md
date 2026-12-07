# Supabase setup

The app runs without Supabase: public pages work, auth pages explain that accounts aren't switched
on, and protected pages redirect to sign-in. To enable accounts:

## 1. Create a project and apply migrations

```bash
npx supabase init          # creates supabase/config.toml (keeps existing migrations)
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push       # applies supabase/migrations/*.sql in order
```

Migrations create all tables, enums, Row Level Security policies, column-level privileges, the
private storage buckets (`design-uploads`, `progress-uploads`) and the trigger that provisions a
profile and a Free subscription for each new user.

Then load the Illustrator knowledge base (idempotent; re-run whenever `src/lib/illustrator/tools`
changes):

```bash
npm run kb:sync            # upserts with SUPABASE_SERVICE_ROLE_KEY from .env.local
# or paste supabase/seed/illustrator_tools.sql into the SQL editor
```

## 2. Environment variables

From **Project Settings → API**, set in `.env.local` (and in Vercel):

```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon / publishable key>
SUPABASE_SERVICE_ROLE_KEY=<service role / secret key>   # server only
NEXT_PUBLIC_APP_URL=https://<your-domain>
```

`NEXT_PUBLIC_*` values are inlined at build time, so redeploy after changing them.

## 3. Auth settings (Authentication → URL Configuration)

- **Site URL**: your `NEXT_PUBLIC_APP_URL`.
- **Redirect URLs**: add `https://<your-domain>/auth/confirm` (and
  `http://localhost:3000/auth/confirm` for development).

## 4. Email templates (Authentication → Email Templates)

Use the token-hash flow so links work across devices and browsers:

- **Confirm signup**:
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
- **Reset password**:
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`

The default `{{ .ConfirmationURL }}` templates also work (PKCE `code` flow), as long as the user
opens the link in the same browser they signed up in.

## 5. Verify

- `GET /api/health` should report `"supabase": true`.
- Register, confirm the email, complete onboarding, then sign out and back in.

## Testing the database locally

`npm run test:db` starts a throwaway PostgreSQL, applies a small shim of Supabase's `auth` and
`storage` schemas (`supabase/tests/supabase-shim.sql`), runs every migration, applies `supabase/seed/*.sql` twice (proving it is idempotent), then runs the RLS
tests in `tests/db/`. It needs PostgreSQL 15+ binaries but no Docker or Supabase account.
