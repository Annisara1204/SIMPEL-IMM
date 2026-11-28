-- Kontrak tabel aturan pengingat: semua akun berwenang boleh membaca,
-- hanya Admin Sistem yang boleh menulis; anon tidak punya hak.
\set ON_ERROR_STOP on
begin;

do $$
begin
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='readiness_notice_rules' and c.relrowsecurity
  ) then
    raise exception 'RLS pada readiness_notice_rules tidak aktif.';
  end if;
  if has_table_privilege('anon','public.readiness_notice_rules','SELECT')
    or has_table_privilege('anon','public.readiness_notice_rules','INSERT') then
    raise exception 'anon tidak boleh mengakses aturan pengingat.';
  end if;
  if not has_table_privilege('authenticated','public.readiness_notice_rules','SELECT') then
    raise exception 'Akun berwenang harus bisa membaca aturan.';
  end if;
  if not has_table_privilege('authenticated','public.readiness_notice_rules','INSERT') then
    raise exception 'Hak INSERT diberikan ke authenticated; penegakan Admin ada di policy.';
  end if;
end $$;

select id::text as admin_id from public.profiles where role='admin_system' limit 1 \gset
select id::text as kader_id from public.profiles where role='bidang_kader' limit 1 \gset
select set_config('imm_test.admin_id', :'admin_id', false);
select set_config('imm_test.kader_id', :'kader_id', false);

do $$
declare
  v_denied boolean := false;
begin
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', current_setting('imm_test.kader_id', true), true);
  begin
    insert into public.readiness_notice_rules(code,title,message)
    values ('rls_probe','Uji','Pesan uji untuk pemeriksaan hak akses.');
  exception when insufficient_privilege or raise_exception then
    v_denied := true;
  end;
  if not v_denied then raise exception 'Bidang Kader tidak boleh menulis aturan.'; end if;

  reset role;
end $$;

rollback;
