-- DesignTutor AI — core tables.
--
-- Ownership model: every user-owned row carries user_id. Child tables use
-- composite foreign keys (parent_id, user_id) -> parent(id, user_id) so a row
-- can never point at another user's parent, independent of RLS.

-- ───────────────────────── profiles ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  avatar_url text,
  skill_level public.skill_level not null default 'absolute_beginner',
  operating_system public.operating_system,
  illustrator_version text check (char_length(illustrator_version) <= 40),
  learning_goals text[] not null default '{}',
  onboarded_at timestamptz,
  -- Explicit opt-in only. Uploads are never used for training without it.
  ai_training_consent boolean not null default false,
  consent_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─────────────────────── illustrator_tools ───────────────────────
-- Shared, read-only knowledge base (seeded in Phase 4).
create table public.illustrator_tools (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  category text not null,
  icon text,
  shortcut_windows text,
  shortcut_mac text,
  toolbar_location text not null,
  menu_path text,
  purpose text not null,
  beginner_explanation text not null,
  instructions jsonb not null default '[]',
  common_mistakes text[] not null default '{}',
  related_slugs text[] not null default '{}',
  examples text[] not null default '{}',
  min_version text,
  version_notes jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── projects ─────────────────────────
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 2000),
  status public.project_status not null default 'draft',
  collection text check (char_length(collection) <= 60),
  is_favourite boolean not null default false,
  archived_at timestamptz,
  completed_at timestamptz,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index projects_user_activity_idx on public.projects (user_id, last_activity_at desc);
create index projects_user_status_idx on public.projects (user_id, status);

-- Primary + additional reference images for a project.
create table public.project_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  user_id uuid not null default auth.uid(),
  kind public.asset_kind not null default 'reference',
  storage_path text not null unique,
  original_filename text check (char_length(original_filename) <= 255),
  mime_type text not null,
  byte_size integer not null check (byte_size > 0 and byte_size <= 15728640),
  width integer check (width > 0),
  height integer check (height > 0),
  sha256 text,
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);
create index project_assets_project_idx on public.project_assets (project_id, position);
-- At most one primary reference per project.
create unique index project_assets_one_primary_idx
  on public.project_assets (project_id) where kind = 'primary';

-- ───────────────────── design_analyses ─────────────────────
create table public.design_analyses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  user_id uuid not null,
  version integer not null default 1,
  status public.generation_status not null default 'queued',
  provider text,
  model text,
  is_mock boolean not null default false,
  schema_version integer not null default 1,
  result jsonb,                 -- validated analysis (zod schema)
  overall_confidence numeric(4, 3) check (overall_confidence between 0 and 1),
  user_corrections jsonb,       -- edits made on the confirmation screen
  confirmed_at timestamptz,
  error_message text,
  attempts smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, version),
  unique (id, user_id),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);
create index design_analyses_user_idx on public.design_analyses (user_id, created_at desc);

-- ───────────────────────── tutorials ─────────────────────────
create table public.tutorials (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  user_id uuid not null,
  analysis_id uuid,
  status public.generation_status not null default 'queued',
  title text,
  summary text,
  difficulty text check (difficulty in ('beginner', 'intermediate', 'advanced')),
  estimated_minutes integer check (estimated_minutes > 0),
  illustrator_version text,
  construction_plan jsonb,      -- validated plan (zod schema)
  provider text,
  model text,
  is_mock boolean not null default false,
  schema_version integer not null default 1,
  error_message text,
  attempts smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade,
  foreign key (analysis_id, user_id) references public.design_analyses (id, user_id) on delete set null (analysis_id)
);
create index tutorials_project_idx on public.tutorials (project_id, created_at desc);
create index tutorials_user_idx on public.tutorials (user_id, created_at desc);

create table public.tutorial_steps (
  id uuid primary key default gen_random_uuid(),
  tutorial_id uuid not null,
  user_id uuid not null,
  step_number integer not null check (step_number > 0),
  title text not null,
  objective text not null,
  tool_slug text references public.illustrator_tools (slug) on update cascade on delete set null,
  tool_name text not null,
  content jsonb not null,       -- instructions, settings, mistakes, troubleshooting, criteria
  visual jsonb,                 -- diagram spec rendered to SVG (Phase 8)
  created_at timestamptz not null default now(),
  unique (tutorial_id, step_number),
  foreign key (tutorial_id, user_id) references public.tutorials (id, user_id) on delete cascade
);

-- ───────────────────────── user_progress ─────────────────────────
create table public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  tutorial_id uuid not null,
  current_step integer not null default 1 check (current_step > 0),
  completed_steps integer[] not null default '{}',
  completion_percentage numeric(5, 2) not null default 0
    check (completion_percentage between 0 and 100),
  skills_practised text[] not null default '{}',
  started_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, tutorial_id),
  foreign key (tutorial_id, user_id) references public.tutorials (id, user_id) on delete cascade
);
create index user_progress_activity_idx on public.user_progress (user_id, last_activity_at desc);

-- ───────────────────────── progress_uploads ─────────────────────────
create table public.progress_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  tutorial_id uuid not null,
  step_number integer not null check (step_number > 0),
  storage_path text not null unique,
  mime_type text not null,
  byte_size integer not null check (byte_size > 0 and byte_size <= 15728640),
  feedback_status public.generation_status not null default 'queued',
  feedback jsonb,
  provider text,
  model text,
  is_mock boolean not null default false,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (tutorial_id, user_id) references public.tutorials (id, user_id) on delete cascade
);
create index progress_uploads_tutorial_idx on public.progress_uploads (tutorial_id, created_at desc);

-- ───────────────────────── tutor ─────────────────────────
create table public.tutor_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  tutorial_id uuid not null,
  title text check (char_length(title) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (tutorial_id, user_id) references public.tutorials (id, user_id) on delete cascade
);
create index tutor_conversations_tutorial_idx on public.tutor_conversations (tutorial_id, updated_at desc);

create table public.tutor_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  user_id uuid not null,
  role public.message_role not null,
  content text not null check (char_length(content) <= 20000),
  step_number integer check (step_number > 0),
  progress_upload_id uuid,
  provider text,
  model text,
  is_mock boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (conversation_id, user_id) references public.tutor_conversations (id, user_id) on delete cascade,
  foreign key (progress_upload_id, user_id) references public.progress_uploads (id, user_id) on delete set null (progress_upload_id)
);
create index tutor_messages_conversation_idx on public.tutor_messages (conversation_id, created_at);

-- ───────────────────────── billing ─────────────────────────
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  plan public.plan_tier not null default 'free',
  status public.subscription_status not null default 'active',
  paystack_customer_code text,
  paystack_subscription_code text unique,
  paystack_email_token text,
  paystack_plan_code text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.usage_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind public.usage_kind not null,
  quantity integer not null default 1 check (quantity > 0),
  provider text,
  model text,
  is_mock boolean not null default false,
  input_tokens integer check (input_tokens >= 0),
  output_tokens integer check (output_tokens >= 0),
  estimated_cost_usd numeric(12, 6) check (estimated_cost_usd >= 0),
  project_id uuid references public.projects (id) on delete set null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index usage_records_user_kind_idx on public.usage_records (user_id, kind, created_at desc);

-- ───────────────────────── updated_at triggers ─────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'illustrator_tools', 'projects', 'design_analyses', 'tutorials',
    'user_progress', 'progress_uploads', 'tutor_conversations', 'subscriptions'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
