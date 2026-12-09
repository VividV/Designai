-- Phase 8: store each step's diagram with the step.
--
-- tutorial_steps.visual already exists (jsonb). complete_tutorial() now also
-- writes it, still in one transaction with the tutorial. The signature is
-- unchanged, so `create or replace` keeps the service-role-only grant; it is
-- restated below to be explicit.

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
    (tutorial_id, user_id, step_number, title, objective, tool_slug, tool_name, content, visual)
  select p_tutorial_id, t.user_id, s.step_number, s.title, s.objective, s.tool_slug, s.tool_name,
         s.content, nullif(s.visual, 'null'::jsonb)
    from public.tutorials t,
         jsonb_to_recordset(p_steps) as s(
           step_number integer, title text, objective text,
           tool_slug text, tool_name text, content jsonb, visual jsonb
         )
   where t.id = p_tutorial_id;
end;
$$;

revoke all on function public.complete_tutorial(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.complete_tutorial(uuid, jsonb, jsonb) to service_role;
