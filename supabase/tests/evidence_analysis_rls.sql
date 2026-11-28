-- Kontrak RLS analisis bukti: hanya Admin Sistem dan koordinator kegiatan.
-- Dijalankan di DEV; semua perubahan di-rollback.
\set ON_ERROR_STOP on
begin;

-- 1. Empat tabel baru ada dan RLS aktif.
do $$
declare
  t text;
begin
  foreach t in array array[
    'evidence_analysis_runs', 'evidence_analysis_codes',
    'evidence_analysis_quotes', 'evidence_analysis_participant_drafts'
  ] loop
    if not exists (
      select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = t and c.relrowsecurity
    ) then
      raise exception 'RLS tidak aktif pada public.%', t;
    end if;
  end loop;
end $$;

-- 2. anon tidak punya hak apa pun pada tabel analisis.
do $$
declare
  t text;
begin
  foreach t in array array[
    'evidence_analysis_runs', 'evidence_analysis_codes',
    'evidence_analysis_quotes', 'evidence_analysis_participant_drafts'
  ] loop
    if has_table_privilege('anon', 'public.' || t, 'SELECT')
      or has_table_privilege('anon', 'public.' || t, 'INSERT')
      or has_table_privilege('anon', 'public.' || t, 'UPDATE')
      or has_table_privilege('anon', 'public.' || t, 'DELETE') then
      raise exception 'anon masih memiliki hak pada public.%', t;
    end if;
  end loop;
end $$;

-- 3. Kolom asal-usul tersedia pada evaluasi kolektif.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'collective_evaluations'
      and column_name in ('evidence_summary', 'evidence_summary_run_id',
                          'evidence_summary_approved_by', 'evidence_summary_approved_at')
    group by table_name having count(*) = 4
  ) then
    raise exception 'Kolom bukti yang disetujui belum lengkap.';
  end if;
end $$;

-- 4. Policy baca/insert/update tersedia.
do $$
begin
  if (select count(*) from pg_policies
      where schemaname = 'public' and tablename like 'evidence_analysis_%') < 9 then
    raise exception 'Policy RLS analisis bukti belum lengkap.';
  end if;
end $$;

-- 5. Simulasi peran: Bidang Kader tidak boleh membaca run yang ada.
select id::text as ev from public.events
where archived_at is null order by starts_on desc limit 1 \gset
select id::text as rubric from public.rubric_versions
where event_id = :'ev' order by version desc limit 1 \gset
select id::text as admin_id from public.profiles
where role='admin_system' limit 1 \gset
select id::text as kader_id from public.profiles
where role='bidang_kader' limit 1 \gset

insert into public.evidence_analysis_runs(
  event_id, rubric_version_id, codebook_version, config_hash,
  item_count, matched_count, unmatched_count, created_by
) values (
  :'ev'::uuid, :'rubric'::uuid, 'test', 'hash',
  1, 1, 0, :'admin_id'::uuid
);

select set_config('imm_test.kader_id', :'kader_id', false);

do $$
declare
  v_seen boolean := false;
begin
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',
    current_setting('imm_test.kader_id', true), true);
  begin
    select true into v_seen
    from public.evidence_analysis_runs
    where config_hash = 'hash' limit 1;
  exception when others then
    v_seen := false;
  end;
  if v_seen then
    raise exception 'Bidang Kader tidak boleh membaca run analisis bukti.';
  end if;
  reset role;
end $$;

rollback;
