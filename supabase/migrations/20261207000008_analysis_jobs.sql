-- Phase 5: design analysis jobs.
-- design_analyses rows are written only by the server (service role); users
-- read their own via RLS (see 0003). These columns support job tracking.

alter table public.design_analyses
  add column asset_id uuid references public.project_assets (id) on delete set null,
  -- "<asset id>:<asset updated_at>" at analysis time; differs once the
  -- reference is replaced, cropped or rotated, so the UI can flag it as outdated.
  add column asset_fingerprint text,
  add column started_at timestamptz,
  add column completed_at timestamptz;

-- At most one queued/running analysis per project (double clicks, two tabs).
create unique index design_analyses_one_active_idx
  on public.design_analyses (project_id)
  where status in ('queued', 'running');

create index design_analyses_project_idx
  on public.design_analyses (project_id, version desc);
