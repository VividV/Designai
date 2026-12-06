-- DesignTutor AI — foundation: extensions, enums, shared helpers.

create extension if not exists pgcrypto with schema extensions;

create type public.skill_level as enum ('absolute_beginner', 'beginner', 'intermediate');
create type public.operating_system as enum ('windows', 'macos');
create type public.project_status as enum (
  'draft',        -- created, no primary reference yet
  'uploaded',     -- primary reference stored
  'analysing',
  'analysed',     -- awaiting user confirmation / correction
  'generating',   -- construction plan + tutorial in progress
  'ready',        -- tutorial available, not started
  'in_progress',
  'completed',
  'failed'
);
create type public.generation_status as enum ('queued', 'running', 'succeeded', 'failed');
create type public.asset_kind as enum ('primary', 'reference');
create type public.message_role as enum ('user', 'assistant');
create type public.plan_tier as enum ('free', 'pro');
create type public.subscription_status as enum (
  'active', 'non_renewing', 'attention', 'cancelled', 'expired'
);
create type public.usage_kind as enum (
  'design_analysis', 'tutorial_generation', 'tutor_message', 'screenshot_feedback'
);

-- Keeps updated_at current on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
