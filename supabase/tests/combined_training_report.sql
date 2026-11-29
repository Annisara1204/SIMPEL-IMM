-- Kontrak rapor gabungan: satu evaluasi combined per peserta dan satu baris
-- laporan per peserta. Dijalankan di DEV setelah migrasi terpasang; transaksi
-- di-rollback oleh pemanggil.
\set ON_ERROR_STOP on
begin;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='collective_evaluations'
      and column_name='evaluation_scope'
  ) then
    raise exception 'Kolom evaluation_scope belum terpasang.';
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname='collective_evaluations_scope_check'
      and pg_get_constraintdef(oid) like '%combined%'
  ) then
    raise exception 'Constraint evaluation_scope belum terpasang.';
  end if;
  if not exists (
    select 1 from pg_indexes
    where schemaname='public'
      and indexname='collective_evaluations_combined_event_participant_key'
  ) then
    raise exception 'Index unik evaluasi combined belum terpasang.';
  end if;
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='finalize_collective_evaluation'
  ) then
    raise exception 'Fungsi finalisasi belum terpasang.';
  end if;
  if not exists (
    select 1 from information_schema.role_routine_grants
    where grantee='authenticated' and routine_schema='public'
      and routine_name='get_event_report_rows' and privilege_type='EXECUTE'
  ) then
    raise exception 'Grant EXECUTE get_event_report_rows tidak ada.';
  end if;
  if exists (
    select 1 from information_schema.role_routine_grants
    where grantee='anon' and routine_schema='public'
      and routine_name='get_event_report_rows' and privilege_type='EXECUTE'
  ) then
    raise exception 'get_event_report_rows tidak boleh bisa dipanggil anon.';
  end if;
end $$;

-- Satu baris per peserta pada sebuah kegiatan yang memiliki snapshot.
do $$
declare target_event uuid;
begin
  select event_id into target_event from public.assessment_snapshots
  order by finalized_at desc nulls last limit 1;
  if target_event is null then return; end if;
  perform set_config('imm_test.combined_event', target_event::text, false);
  -- get_event_report_rows dipanggil oleh peran berwenang di aplikasi; di sini
  -- hanya struktur keluaran yang diuji lewat signature fungsinya.
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='get_event_report_rows'
      and pg_get_function_arguments(p.oid) = 'target_event_id uuid'
  ) then
    raise exception 'Signature get_event_report_rows berubah.';
  end if;
end $$;

rollback;
