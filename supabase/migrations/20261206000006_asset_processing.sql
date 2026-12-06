-- DesignTutor AI — processed derivatives for uploaded reference images.
--
-- storage_path   : normalised full-resolution raster ("source"), metadata stripped
-- original_path  : sanitised original, kept only for SVG uploads
-- working_path   : crop/rotation applied, <= 2048px — used for display and AI analysis
-- thumbnail_path : small preview for lists

alter table public.project_assets
  add column source_format text not null default 'png'
    check (source_format in ('jpeg', 'png', 'webp', 'svg', 'pdf')),
  add column original_path text,
  add column working_path text,
  add column thumbnail_path text,
  add column rotation smallint not null default 0 check (rotation in (0, 90, 180, 270)),
  add column crop jsonb,
  add column updated_at timestamptz not null default now();

create trigger set_updated_at before update on public.project_assets
  for each row execute function public.set_updated_at();

comment on column public.project_assets.source_format is
  'Format the user uploaded (detected from file bytes, not the file name).';
