-- Phase 4: Illustrator knowledge base.
-- The authored source of truth lives in src/lib/illustrator/tools/*.ts. These
-- columns mirror it so tutorial steps and analytics can join against the
-- table. Rows are written by supabase/seed/illustrator_tools.sql
-- (generated: `npm run kb:seed`) or `npm run kb:sync` (service role).

alter table public.illustrator_tools
  add column kind text not null default 'tool'
    check (kind in ('tool', 'panel', 'command', 'effect')),
  add column difficulty text not null default 'beginner'
    check (difficulty in ('beginner', 'intermediate')),
  add column aliases text[] not null default '{}',
  add column data jsonb not null default '{}',
  add column content_version integer not null default 1;

alter table public.illustrator_tools
  alter column version_notes set default '[]';

create index illustrator_tools_category_idx on public.illustrator_tools (category);
create index illustrator_tools_aliases_idx on public.illustrator_tools using gin (aliases);

comment on column public.illustrator_tools.data is
  'Full validated knowledge-base entry (see src/lib/illustrator/schema.ts).';
