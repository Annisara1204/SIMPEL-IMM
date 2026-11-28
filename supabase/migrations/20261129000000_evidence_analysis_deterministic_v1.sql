-- Analisis deterministik atas bukti observasi: rekap kode per kegiatan dan
-- draf ringkasan per peserta. Tanpa AI. Hasil hanya untuk Admin Sistem dan
-- koordinator kegiatan. Teks yang disetujui koordinator ikut ke snapshot rapor.

create table if not exists public.evidence_analysis_runs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  rubric_version_id uuid not null references public.rubric_versions(id) on delete restrict,
  codebook_version text not null,
  config_hash text not null,
  item_count integer not null default 0 check (item_count >= 0),
  matched_count integer not null default 0 check (matched_count >= 0),
  unmatched_count integer not null default 0 check (unmatched_count >= 0),
  is_active boolean not null default true,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check (matched_count + unmatched_count = item_count)
);

create unique index if not exists evidence_analysis_runs_active_unique
  on public.evidence_analysis_runs (event_id, rubric_version_id) where is_active;

create table if not exists public.evidence_analysis_codes (
  id bigint generated always as identity primary key,
  run_id uuid not null references public.evidence_analysis_runs(id) on delete restrict,
  code text not null,
  label text not null,
  kind text not null check (kind in ('aspect', 'indicator', 'other')),
  occurrences integer not null check (occurrences >= 0),
  participants integer not null check (participants >= 0),
  observers integer not null check (observers >= 0),
  position integer not null default 0,
  unique (run_id, code)
);

create table if not exists public.evidence_analysis_quotes (
  id bigint generated always as identity primary key,
  run_id uuid not null references public.evidence_analysis_runs(id) on delete restrict,
  code text not null,
  rating_id uuid not null references public.assessment_ratings(id) on delete restrict,
  participant_id uuid not null references public.participants(id) on delete restrict,
  observer_name text not null default '',
  excerpt_raw text not null,
  excerpt_redacted text not null,
  uncertain boolean not null default false,
  redacted boolean not null default false,
  unique (run_id, rating_id, code)
);

create table if not exists public.evidence_analysis_participant_drafts (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.evidence_analysis_runs(id) on delete restrict,
  participant_id uuid not null references public.participants(id) on delete restrict,
  rubric_version_id uuid not null references public.rubric_versions(id) on delete restrict,
  draft_text text not null,
  edited_text text,
  status text not null default 'draft' check (status in ('draft', 'approved', 'rejected')),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (run_id, participant_id, rubric_version_id),
  check (
    (status = 'draft' and approved_by is null and approved_at is null)
    or (status in ('approved', 'rejected') and approved_by is not null and approved_at is not null)
  )
);

alter table public.collective_evaluations
  add column if not exists evidence_summary text not null default '',
  add column if not exists evidence_summary_run_id uuid references public.evidence_analysis_runs(id),
  add column if not exists evidence_summary_approved_by uuid references auth.users(id),
  add column if not exists evidence_summary_approved_at timestamptz;

create index if not exists evidence_analysis_runs_event_idx
  on public.evidence_analysis_runs (event_id, created_at desc);
create index if not exists evidence_analysis_codes_run_idx
  on public.evidence_analysis_codes (run_id, position);
create index if not exists evidence_analysis_quotes_run_idx
  on public.evidence_analysis_quotes (run_id, code);
create index if not exists evidence_analysis_drafts_run_idx
  on public.evidence_analysis_participant_drafts (run_id, participant_id);

-- Run hanya boleh dibuat dan dinonaktifkan. Isi run tidak boleh ditimpa.
create or replace function public.evidence_analysis_run_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.event_id <> old.event_id
    or new.rubric_version_id <> old.rubric_version_id
    or new.codebook_version <> old.codebook_version
    or new.config_hash <> old.config_hash
    or new.item_count <> old.item_count
    or new.matched_count <> old.matched_count
    or new.unmatched_count <> old.unmatched_count
    or new.created_by <> old.created_by
    or new.created_at <> old.created_at
    or new.is_active is distinct from false
    or old.is_active is distinct from true then
    raise exception 'Run analisis bukti hanya dapat dinonaktifkan.';
  end if;
  return new;
end $$;
drop trigger if exists evidence_analysis_run_guard on public.evidence_analysis_runs;
create trigger evidence_analysis_run_guard before update on public.evidence_analysis_runs
  for each row execute function public.evidence_analysis_run_guard();

alter table public.evidence_analysis_runs enable row level security;
alter table public.evidence_analysis_codes enable row level security;
alter table public.evidence_analysis_quotes enable row level security;
alter table public.evidence_analysis_participant_drafts enable row level security;

drop policy if exists evidence_runs_read on public.evidence_analysis_runs;
create policy evidence_runs_read on public.evidence_analysis_runs for select to authenticated
  using ((select public.is_admin_system()) or (select public.is_assessment_moderator(event_id)));
drop policy if exists evidence_runs_insert on public.evidence_analysis_runs;
create policy evidence_runs_insert on public.evidence_analysis_runs for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and is_active
    and ((select public.is_admin_system()) or (select public.is_assessment_moderator(event_id)))
  );
drop policy if exists evidence_runs_deactivate on public.evidence_analysis_runs;
create policy evidence_runs_deactivate on public.evidence_analysis_runs for update to authenticated
  using ((select public.is_admin_system()) or (select public.is_assessment_moderator(event_id)))
  with check (is_active = false);

drop policy if exists evidence_codes_read on public.evidence_analysis_codes;
create policy evidence_codes_read on public.evidence_analysis_codes for select to authenticated
  using (exists (
    select 1 from public.evidence_analysis_runs r
    where r.id = run_id
      and ((select public.is_admin_system()) or (select public.is_assessment_moderator(r.event_id)))
  ));
drop policy if exists evidence_codes_insert on public.evidence_analysis_codes;
create policy evidence_codes_insert on public.evidence_analysis_codes for insert to authenticated
  with check (exists (
    select 1 from public.evidence_analysis_runs r
    where r.id = run_id and r.is_active
      and ((select public.is_admin_system()) or (select public.is_assessment_moderator(r.event_id)))
  ));

drop policy if exists evidence_quotes_read on public.evidence_analysis_quotes;
create policy evidence_quotes_read on public.evidence_analysis_quotes for select to authenticated
  using (exists (
    select 1 from public.evidence_analysis_runs r
    where r.id = run_id
      and ((select public.is_admin_system()) or (select public.is_assessment_moderator(r.event_id)))
  ));
drop policy if exists evidence_quotes_insert on public.evidence_analysis_quotes;
create policy evidence_quotes_insert on public.evidence_analysis_quotes for insert to authenticated
  with check (exists (
    select 1 from public.evidence_analysis_runs r
    where r.id = run_id and r.is_active
      and ((select public.is_admin_system()) or (select public.is_assessment_moderator(r.event_id)))
  ));

drop policy if exists evidence_drafts_read on public.evidence_analysis_participant_drafts;
create policy evidence_drafts_read on public.evidence_analysis_participant_drafts for select to authenticated
  using (exists (
    select 1 from public.evidence_analysis_runs r
    where r.id = run_id
      and ((select public.is_admin_system()) or (select public.is_assessment_moderator(r.event_id)))
  ));
drop policy if exists evidence_drafts_insert on public.evidence_analysis_participant_drafts;
create policy evidence_drafts_insert on public.evidence_analysis_participant_drafts for insert to authenticated
  with check (exists (
    select 1 from public.evidence_analysis_runs r
    where r.id = run_id and r.is_active
      and ((select public.is_admin_system()) or (select public.is_assessment_moderator(r.event_id)))
  ));
drop policy if exists evidence_drafts_review on public.evidence_analysis_participant_drafts;
create policy evidence_drafts_review on public.evidence_analysis_participant_drafts for update to authenticated
  using (
    status = 'draft'
    and exists (
      select 1 from public.evidence_analysis_runs r
      where r.id = run_id and r.is_active
        and ((select public.is_admin_system()) or (select public.is_assessment_moderator(r.event_id)))
    )
  )
  with check (
    status in ('approved', 'rejected')
    and approved_by = (select auth.uid())
    and approved_at is not null
    and exists (
      select 1 from public.evidence_analysis_runs r
      where r.id = run_id and r.is_active
        and ((select public.is_admin_system()) or (select public.is_assessment_moderator(r.event_id)))
    )
  );

revoke all on public.evidence_analysis_runs, public.evidence_analysis_codes,
  public.evidence_analysis_quotes, public.evidence_analysis_participant_drafts
  from anon, authenticated;
grant select, insert, update on public.evidence_analysis_runs to authenticated;
grant select, insert on public.evidence_analysis_codes to authenticated;
grant select, insert on public.evidence_analysis_quotes to authenticated;
grant select, insert, update on public.evidence_analysis_participant_drafts to authenticated;

comment on table public.evidence_analysis_runs is
  'Deterministic analysis runs of private observation evidence; immutable except deactivation.';
comment on table public.evidence_analysis_codes is
  'Deductive codes derived from the selected rubric version; one row per code per run.';
comment on table public.evidence_analysis_quotes is
  'Verbatim excerpts with best-effort redaction; raw and redacted text stored separately.';
comment on table public.evidence_analysis_participant_drafts is
  'Per-participant drafts that require coordinator approval before entering a report.';
