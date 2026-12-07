-- Phase 6: analysis review and construction planning.
--
-- The learner's corrections live in design_analyses.user_corrections (already
-- user-writable, validated again by the server on every read). A construction
-- plan is a server-written job, like an analysis, built from a confirmed
-- analysis; tutorials (Phase 7) are generated from a plan.

alter type public.project_status add value if not exists 'planned' after 'analysed';
alter type public.usage_kind add value if not exists 'construction_plan';

create table public.construction_plans (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  user_id uuid not null,
  analysis_id uuid not null,
  -- "<analysis id>:<review editedAt | original>": the exact analysis the plan
  -- was built from; differs once the learner edits their review again.
  analysis_fingerprint text not null,
  version integer not null default 1,
  status public.generation_status not null default 'queued',
  provider text,
  model text,
  is_mock boolean not null default false,
  schema_version integer not null default 1,
  result jsonb,                 -- validated plan (zod schema)
  error_message text,
  attempts smallint not null default 0,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, version),
  unique (id, user_id),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade,
  foreign key (analysis_id, user_id) references public.design_analyses (id, user_id) on delete cascade
);
create index construction_plans_project_idx
  on public.construction_plans (project_id, version desc);
create index construction_plans_user_idx
  on public.construction_plans (user_id, created_at desc);
-- At most one queued/running plan per project.
create unique index construction_plans_one_active_idx
  on public.construction_plans (project_id)
  where status in ('queued', 'running');

create trigger set_updated_at before update on public.construction_plans
  for each row execute function public.set_updated_at();

-- Users read their own plans; only the server writes them.
alter table public.construction_plans enable row level security;
revoke all on table public.construction_plans from anon, authenticated;
grant all on table public.construction_plans to service_role;
grant select on public.construction_plans to authenticated;
create policy "Users read own plans"
  on public.construction_plans for select to authenticated
  using (user_id = (select auth.uid()));

-- Tutorials (Phase 7) record which plan they were generated from.
alter table public.tutorials
  add column plan_id uuid,
  add foreign key (plan_id, user_id)
    references public.construction_plans (id, user_id) on delete set null (plan_id);
