-- Phase 7: tutorial generation jobs.
--
-- A tutorial is written from a succeeded construction plan. Like analyses and
-- plans it is a server-written job: one active per project, versions kept.
-- complete_tutorial() stores the steps and marks the job succeeded in one
-- transaction, so a learner never sees a tutorial with missing steps.

alter table public.tutorials
  add column version integer not null default 1,
  add column started_at timestamptz,
  add column completed_at timestamptz,
  -- Setup checklist, finishing checklist, tools, artboard (zod schema).
  add column overview jsonb,
  -- Learner details the tutorial was written for: skill, OS, Illustrator version.
  add column learner jsonb,
  add constraint tutorials_project_version_key unique (project_id, version);

create unique index tutorials_one_active_idx
  on public.tutorials (project_id)
  where status in ('queued', 'running');

create or replace function public.complete_tutorial(
  p_tutorial_id uuid,
  p_tutorial jsonb,
  p_steps jsonb
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Only a running job can complete; anything else (expired, already done)
  -- raises, which rolls back the step inserts below.
  update public.tutorials
     set status = 'succeeded',
         title = p_tutorial ->> 'title',
         summary = p_tutorial ->> 'summary',
         difficulty = p_tutorial ->> 'difficulty',
         estimated_minutes = (p_tutorial ->> 'estimated_minutes')::integer,
         overview = p_tutorial -> 'overview',
         model = p_tutorial ->> 'model',
         error_message = null,
         completed_at = now()
   where id = p_tutorial_id and status = 'running';
  if not found then
    raise exception 'tutorial % is not running', p_tutorial_id using errcode = 'P0002';
  end if;

  delete from public.tutorial_steps where tutorial_id = p_tutorial_id;
  insert into public.tutorial_steps
    (tutorial_id, user_id, step_number, title, objective, tool_slug, tool_name, content)
  select p_tutorial_id, t.user_id, s.step_number, s.title, s.objective, s.tool_slug, s.tool_name, s.content
    from public.tutorials t,
         jsonb_to_recordset(p_steps) as s(
           step_number integer, title text, objective text,
           tool_slug text, tool_name text, content jsonb
         )
   where t.id = p_tutorial_id;
end;
$$;

revoke all on function public.complete_tutorial(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.complete_tutorial(uuid, jsonb, jsonb) to service_role;
