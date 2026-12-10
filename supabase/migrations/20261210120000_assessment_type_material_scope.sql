-- Ruang lingkup materi pada jenis penilaian training.
-- Sebelum migrasi ini jenis penilaian hanya terikat kegiatan dan tahap,
-- sehingga jenis khusus satu materi (misalnya Setoran Hafalan untuk
-- Peribadahan) tampil di semua materi. Kolom material_id nullable:
-- null berarti berlaku untuk semua materi pada tahap training.
alter table public.rubric_assessment_types
  add column if not exists material_id uuid;

alter table public.rubric_assessment_types
  add constraint rubric_assessment_types_material_event_fk
  foreign key (material_id, event_id)
  references public.rubric_materials(id, event_id) on delete restrict;

alter table public.rubric_assessment_types
  add constraint rubric_assessment_types_material_stage_check
  check ((stage = 'training') or (material_id is null));

-- Backfill: jenis yang versinya selama ini hanya ada pada satu materi
-- training dibatasi ke materi itu. Jenis dengan versi pada banyak materi
-- tetap global (material_id null).
with single_material_types as (
  select rv.assessment_type_id, (array_agg(distinct rv.material_id))[1] as material_id
  from public.rubric_versions rv
  where rv.stage = 'training' and rv.material_id is not null
  group by rv.assessment_type_id
  having count(distinct rv.material_id) = 1
)
update public.rubric_assessment_types t
set material_id = s.material_id
from single_material_types s
where s.assessment_type_id = t.id
  and t.stage = 'training'
  and t.material_id is null;

-- Unik per kegiatan, tahap, dan nama kini berlaku per ruang lingkup:
-- satu baris global dan satu baris per materi untuk nama yang sama.
alter table public.rubric_assessment_types
  drop constraint if exists rubric_assessment_types_event_id_stage_name_key;

create unique index if not exists rubric_assessment_types_global_name_key
  on public.rubric_assessment_types(event_id, stage, name)
  where material_id is null;

create unique index if not exists rubric_assessment_types_material_name_key
  on public.rubric_assessment_types(event_id, stage, name, material_id)
  where material_id is not null;

create index if not exists rubric_assessment_types_event_stage_material_idx
  on public.rubric_assessment_types(event_id, stage, material_id, position);

revoke all on public.rubric_assessment_types from anon;
