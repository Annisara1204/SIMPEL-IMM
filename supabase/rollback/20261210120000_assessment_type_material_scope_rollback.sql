-- Rollback ruang lingkup materi pada jenis penilaian.
-- Peringatan: penambahan constraint unik lama akan gagal bila sudah ada
-- nama jenis yang sama pada lebih dari satu ruang lingkup. Hapus baris
-- duplikat lintas ruang lingkup itu lebih dulu bila muncul.
drop index if exists public.rubric_assessment_types_global_name_key;
drop index if exists public.rubric_assessment_types_material_name_key;
drop index if exists public.rubric_assessment_types_event_stage_material_idx;

alter table public.rubric_assessment_types
  drop constraint if exists rubric_assessment_types_material_stage_check;

alter table public.rubric_assessment_types
  drop constraint if exists rubric_assessment_types_material_event_fk;

alter table public.rubric_assessment_types
  add constraint rubric_assessment_types_event_id_stage_name_key
  unique (event_id, stage, name);

alter table public.rubric_assessment_types
  drop column if exists material_id;

revoke all on public.rubric_assessment_types from anon;
