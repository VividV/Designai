-- DesignTutor AI — Row Level Security and privileges.
--
-- Principle: users read only their own rows. Users write directly only data
-- they author (projects, assets, progress, conversations, profile fields).
-- AI output, billing and usage are written by trusted server code with the
-- service role, after entitlement checks.
--
-- Supabase grants broad table privileges to anon/authenticated by default, so
-- every table first has all privileges revoked, then precise grants added.
-- Column-level UPDATE grants stop users editing server-owned columns
-- (e.g. status, is_mock, AI results) even on their own rows.

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'illustrator_tools', 'projects', 'project_assets', 'design_analyses',
    'tutorials', 'tutorial_steps', 'user_progress', 'progress_uploads',
    'tutor_conversations', 'tutor_messages', 'subscriptions', 'usage_records'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
  end loop;
end $$;

-- ───────────── illustrator_tools: public read-only knowledge base ─────────────
grant select on public.illustrator_tools to anon, authenticated;
create policy "Tools are readable by everyone"
  on public.illustrator_tools for select to anon, authenticated using (true);

-- ───────────── profiles ─────────────
grant select on public.profiles to authenticated;
grant update (
  display_name, avatar_url, skill_level, operating_system, illustrator_version,
  learning_goals, onboarded_at, ai_training_consent, consent_updated_at
) on public.profiles to authenticated;
create policy "Users read own profile"
  on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Users update own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ───────────── projects ─────────────
grant select, delete on public.projects to authenticated;
grant insert (title, description, collection, is_favourite) on public.projects to authenticated;
grant update (title, description, collection, is_favourite, archived_at, last_activity_at)
  on public.projects to authenticated;
create policy "Users read own projects"
  on public.projects for select to authenticated using (user_id = (select auth.uid()));
create policy "Users create own projects"
  on public.projects for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update own projects"
  on public.projects for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete own projects"
  on public.projects for delete to authenticated using (user_id = (select auth.uid()));

-- ───────────── project_assets ─────────────
-- Inserts happen server-side after validation/sanitisation; users may read and remove.
grant select, delete on public.project_assets to authenticated;
create policy "Users read own assets"
  on public.project_assets for select to authenticated using (user_id = (select auth.uid()));
create policy "Users delete own assets"
  on public.project_assets for delete to authenticated using (user_id = (select auth.uid()));

-- ───────────── design_analyses ─────────────
grant select on public.design_analyses to authenticated;
grant update (user_corrections, confirmed_at) on public.design_analyses to authenticated;
create policy "Users read own analyses"
  on public.design_analyses for select to authenticated using (user_id = (select auth.uid()));
create policy "Users correct own analyses"
  on public.design_analyses for update to authenticated
  using (user_id = (select auth.uid()) and status = 'succeeded')
  with check (user_id = (select auth.uid()));

-- ───────────── tutorials & steps: read-only for users ─────────────
grant select on public.tutorials, public.tutorial_steps to authenticated;
create policy "Users read own tutorials"
  on public.tutorials for select to authenticated using (user_id = (select auth.uid()));
create policy "Users read own tutorial steps"
  on public.tutorial_steps for select to authenticated using (user_id = (select auth.uid()));

-- ───────────── user_progress ─────────────
grant select on public.user_progress to authenticated;
grant insert (tutorial_id, current_step, completed_steps, completion_percentage, skills_practised)
  on public.user_progress to authenticated;
grant update (current_step, completed_steps, completion_percentage, skills_practised,
  last_activity_at, completed_at) on public.user_progress to authenticated;
create policy "Users read own progress"
  on public.user_progress for select to authenticated using (user_id = (select auth.uid()));
create policy "Users create own progress"
  on public.user_progress for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update own progress"
  on public.user_progress for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ───────────── progress_uploads ─────────────
grant select, delete on public.progress_uploads to authenticated;
create policy "Users read own progress uploads"
  on public.progress_uploads for select to authenticated using (user_id = (select auth.uid()));
create policy "Users delete own progress uploads"
  on public.progress_uploads for delete to authenticated using (user_id = (select auth.uid()));

-- ───────────── tutor ─────────────
grant select, delete on public.tutor_conversations to authenticated;
grant insert (tutorial_id, title) on public.tutor_conversations to authenticated;
grant update (title) on public.tutor_conversations to authenticated;
create policy "Users read own conversations"
  on public.tutor_conversations for select to authenticated using (user_id = (select auth.uid()));
create policy "Users create own conversations"
  on public.tutor_conversations for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Users rename own conversations"
  on public.tutor_conversations for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete own conversations"
  on public.tutor_conversations for delete to authenticated using (user_id = (select auth.uid()));

-- Messages are written by the server (tutor usage limits are enforced there).
grant select on public.tutor_messages to authenticated;
create policy "Users read own messages"
  on public.tutor_messages for select to authenticated using (user_id = (select auth.uid()));

-- ───────────── billing & usage: read-only for users ─────────────
grant select on public.subscriptions, public.usage_records to authenticated;
create policy "Users read own subscription"
  on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy "Users read own usage"
  on public.usage_records for select to authenticated using (user_id = (select auth.uid()));
