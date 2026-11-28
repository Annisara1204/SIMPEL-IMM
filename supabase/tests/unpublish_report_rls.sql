-- Kontrak unpublish_assessment_report: hanya Admin Sistem/koordinator.
-- Tidak menyentuh snapshot final dan meninggalkan jejak audit.
-- Dijalankan di DEV; transaksi di-rollback.
\set ON_ERROR_STOP on
begin;

select id::text as snap from public.assessment_snapshots
order by finalized_at desc limit 1 \gset
select event_id::text as ev, participant_id::text as person
from public.assessment_snapshots where id=:'snap'::uuid \gset
select id::text as admin_id from public.profiles where role='admin_system' limit 1 \gset
select id::text as kader_id from public.profiles where role='bidang_kader' limit 1 \gset
select set_config('imm_test.snap', :'snap', false);
select set_config('imm_test.ev', :'ev', false);
select set_config('imm_test.person', :'person', false);
select set_config('imm_test.admin_id', :'admin_id', false);
select set_config('imm_test.kader_id', :'kader_id', false);

-- Kontrak statis: fungsi ada, grant hanya untuk authenticated.
do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='unpublish_assessment_report'
  ) then
    raise exception 'Fungsi unpublish_assessment_report belum terpasang.';
  end if;
  if not exists (
    select 1 from information_schema.role_routine_grants
    where grantee='authenticated' and routine_schema='public'
      and routine_name='unpublish_assessment_report' and privilege_type='EXECUTE'
  ) then
    raise exception 'Grant EXECUTE authenticated pada fungsi unpublish tidak ada.';
  end if;
  if exists (
    select 1 from information_schema.role_routine_grants
    where grantee='anon' and routine_schema='public'
      and routine_name='unpublish_assessment_report' and privilege_type='EXECUTE'
  ) then
    raise exception 'Fungsi unpublish tidak boleh bisa dipanggil anon.';
  end if;
  if not exists (
    select 1 from pg_constraint c
    where c.conname='assessment_report_publication_audit_action_check'
      and pg_get_constraintdef(c.oid) like '%unpublished%'
  ) then
    raise exception 'Constraint audit belum mengizinkan aksi unpublished.';
  end if;
end $$;

-- Siapkan satu baris publikasi (transaksi akan di-rollback).
insert into public.assessment_report_publications
  (snapshot_id,event_id,participant_id,published_by,published_at,revision)
values (
  current_setting('imm_test.snap', true)::uuid,
  current_setting('imm_test.ev', true)::uuid,
  current_setting('imm_test.person', true)::uuid,
  current_setting('imm_test.admin_id', true)::uuid,
  now(), 99
)
on conflict(snapshot_id) do update set
  published_by=excluded.published_by, published_at=excluded.published_at,
  revision=excluded.revision;

do $$
declare
  v_snap uuid := current_setting('imm_test.snap', true)::uuid;
  v_ev uuid := current_setting('imm_test.ev', true)::uuid;
  v_person uuid := current_setting('imm_test.person', true)::uuid;
  v_admin uuid := current_setting('imm_test.admin_id', true)::uuid;
  v_called boolean;
  v_denied boolean := false;
begin
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', current_setting('imm_test.admin_id', true), true);

  select public.unpublish_assessment_report(v_snap) into v_called;
  if v_called is not true then raise exception 'Admin harus bisa membatalkan penerbitan.'; end if;
  if exists (select 1 from public.assessment_report_publications where snapshot_id=v_snap) then
    raise exception 'Baris publikasi harus terhapus.';
  end if;
  if not exists (
    select 1 from public.assessment_report_publication_audit
    where snapshot_id=v_snap and action='unpublished'
  ) then
    raise exception 'Audit unpublished harus tercatat.';
  end if;
  if not exists (select 1 from public.assessment_snapshots where id=v_snap) then
    raise exception 'Snapshot final tidak boleh ikut terhapus.';
  end if;

  reset role;
  insert into public.assessment_report_publications
    (snapshot_id,event_id,participant_id,published_by,published_at,revision)
  values (v_snap, v_ev, v_person, v_admin, now(), 100)
  on conflict(snapshot_id) do update set
    published_by=excluded.published_by, published_at=excluded.published_at,
    revision=excluded.revision;

  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', current_setting('imm_test.kader_id', true), true);
  begin
    perform public.unpublish_assessment_report(v_snap);
  exception when others then
    v_denied := true;
  end;
  if not v_denied then raise exception 'Bidang Kader tidak boleh membatalkan penerbitan.'; end if;
end $$;

reset role;
rollback;
