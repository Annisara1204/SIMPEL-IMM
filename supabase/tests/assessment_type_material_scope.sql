-- Kontrak ruang lingkup materi jenis penilaian: nama yang sama boleh ada
-- sebagai jenis global dan per materi, duplikat dalam ruang lingkup yang
-- sama ditolak, dan tahap tanpa materi tidak boleh bermateri.
-- Jalankan di DEV. Transaksi di-rollback di akhir penguji.
begin;

select e.id::text as ev_id
from public.events e
join public.rubric_materials m on m.event_id = e.id
group by e.id, e.starts_on
having count(*) >= 2
order by e.starts_on desc
limit 1 \gset

select id::text as mat_a_id from public.rubric_materials
where event_id = :'ev_id'::uuid and archived_at is null
order by position limit 1 \gset

select id::text as mat_b_id from public.rubric_materials
where event_id = :'ev_id'::uuid and archived_at is null
order by position limit 1 offset 1 \gset

select set_config(
  'imm_test.scope_name',
  'Uji Ruang Lingkup ' || substr(gen_random_uuid()::text, 1, 8),
  true
);
select set_config('imm_test.event', :'ev_id', true);
select set_config('imm_test.mat_a', :'mat_a_id', true);
select set_config('imm_test.mat_b', :'mat_b_id', true);

do $$
declare
  ev uuid := current_setting('imm_test.event', true)::uuid;
  mat_a uuid := current_setting('imm_test.mat_a', true)::uuid;
  mat_b uuid := current_setting('imm_test.mat_b', true)::uuid;
  type_name text := current_setting('imm_test.scope_name', true);
  rejected boolean;
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'rubric_assessment_types'
      and column_name = 'material_id'
  ) then
    raise exception 'Kolom material_id belum ada; jalankan migrasi ruang lingkup.';
  end if;

  insert into public.rubric_assessment_types(event_id, stage, name, material_id)
  values (ev, 'training', type_name, mat_a);
  insert into public.rubric_assessment_types(event_id, stage, name, material_id)
  values (ev, 'training', type_name, mat_b);
  insert into public.rubric_assessment_types(event_id, stage, name, material_id)
  values (ev, 'training', type_name, null);
  raise notice 'Nama sama lolos pada ruang lingkup berbeda.';

  rejected := false;
  begin
    insert into public.rubric_assessment_types(event_id, stage, name, material_id)
    values (ev, 'training', type_name, mat_a);
  exception when unique_violation then
    rejected := true;
  end;
  if not rejected then
    raise exception 'Duplikat jenis pada materi yang sama seharusnya ditolak.';
  end if;

  rejected := false;
  begin
    insert into public.rubric_assessment_types(event_id, stage, name, material_id)
    values (ev, 'training', type_name, null);
  exception when unique_violation then
    rejected := true;
  end;
  if not rejected then
    raise exception 'Duplikat jenis global seharusnya ditolak.';
  end if;

  rejected := false;
  begin
    insert into public.rubric_assessment_types(event_id, stage, name, material_id)
    values (ev, 'screening', type_name, mat_a);
  exception when check_violation then
    rejected := true;
  end;
  if not rejected then
    raise exception 'Jenis screening bermateri seharusnya ditolak.';
  end if;

  -- Backfill: jenis yang versinya hanya ada pada satu materi terisi materi itu.
  if exists (
    select 1
    from public.rubric_assessment_types t
    join public.rubric_versions rv on rv.assessment_type_id = t.id
    where t.name = 'Setoran Hafalan' and t.stage = 'training'
  ) and exists (
    select 1
    from public.rubric_assessment_types t
    where t.name = 'Setoran Hafalan' and t.stage = 'training'
      and t.material_id is null
  ) then
    raise exception 'Setoran Hafalan seharusnya sudah ter-backfill ke satu materi.';
  end if;

  raise notice 'Ruang lingkup materi jenis penilaian sesuai kontrak.';
end $$;

rollback;
