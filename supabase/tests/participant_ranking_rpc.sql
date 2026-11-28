-- Kontrak get_ranking_sources: Observer dan semua Instruktur yang ditugaskan
-- boleh membaca sumber peringkat; Kader dan kegiatan tanpa penugasan ditolak.
-- Dijalankan di DEV; transaksi di-rollback.
\set ON_ERROR_STOP on
begin;

select event_id::text as ev from public.assessment_snapshots
where finalized_at is not null
group by event_id order by count(*) desc limit 1 \gset
select id::text as other_ev from public.events
where archived_at is null and id <> :'ev' order by starts_on desc limit 1 \gset
select observer_id::text as observer_id from public.observer_assignments
where event_id = :'ev' limit 1 \gset
select instructor_id::text as instructor_id from public.instructor_event_assignments
where event_id = :'ev' limit 1 \gset
select id::text as admin_id from public.profiles where role='admin_system' limit 1 \gset
select id::text as kader_id from public.profiles where role='bidang_kader' limit 1 \gset

select set_config('imm_test.ev', :'ev', false);
select set_config('imm_test.other_ev', :'other_ev', false);
select set_config('imm_test.observer_id', :'observer_id', false);
select set_config('imm_test.instructor_id', :'instructor_id', false);
select set_config('imm_test.admin_id', :'admin_id', false);
select set_config('imm_test.kader_id', :'kader_id', false);

delete from public.instructor_event_assignments
where event_id = current_setting('imm_test.ev', true)::uuid
  and instructor_id = current_setting('imm_test.instructor_id', true)::uuid
  and position = 'iot';
insert into public.instructor_event_assignments(event_id, instructor_id, assigned_by, position)
values (current_setting('imm_test.ev', true)::uuid,
        current_setting('imm_test.instructor_id', true)::uuid,
        current_setting('imm_test.admin_id', true)::uuid,
        'iot');

do $$
declare
  v_ev uuid := current_setting('imm_test.ev', true)::uuid;
  v_other uuid := current_setting('imm_test.other_ev', true)::uuid;
  v_count integer;
  v_denied boolean := false;
begin
  execute 'set local role authenticated';

  perform set_config('request.jwt.claim.sub',
    current_setting('imm_test.observer_id', true), true);
  select count(*) into v_count from public.get_ranking_sources(v_ev);
  if v_count = 0 then
    raise exception 'Observer yang ditugaskan harus bisa membaca sumber peringkat.';
  end if;

  perform set_config('request.jwt.claim.sub',
    current_setting('imm_test.instructor_id', true), true);
  select count(*) into v_count from public.get_ranking_sources(v_ev);
  if v_count = 0 then
    raise exception 'Instruktur IoT yang ditugaskan harus bisa membaca sumber peringkat.';
  end if;

  perform set_config('request.jwt.claim.sub',
    current_setting('imm_test.admin_id', true), true);
  select count(*) into v_count from public.get_ranking_sources(v_ev);
  if v_count = 0 then
    raise exception 'Admin Sistem harus bisa membaca sumber peringkat.';
  end if;

  perform set_config('request.jwt.claim.sub',
    current_setting('imm_test.kader_id', true), true);
  begin
    perform * from public.get_ranking_sources(v_ev);
  exception when insufficient_privilege or raise_exception then
    v_denied := true;
  end;
  if not v_denied then
    raise exception 'Bidang Kader tidak boleh membaca sumber peringkat.';
  end if;

  perform set_config('request.jwt.claim.sub',
    current_setting('imm_test.observer_id', true), true);
  v_denied := false;
  begin
    perform * from public.get_ranking_sources(v_other);
  exception when insufficient_privilege or raise_exception then
    v_denied := true;
  end;
  if not v_denied then
    raise exception 'Observer tidak boleh membaca kegiatan tanpa penugasan.';
  end if;

  reset role;
end $$;

do $$
begin
  if has_function_privilege('anon', 'public.get_ranking_sources(uuid)', 'EXECUTE') then
    raise exception 'anon tidak boleh menjalankan RPC peringkat.';
  end if;
end $$;

rollback;
