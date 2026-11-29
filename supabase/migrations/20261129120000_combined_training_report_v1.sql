-- Rapor gabungan seluruh materi Pelatihan.
-- Satu evaluasi kolektif dan satu snapshot final per peserta untuk delapan
-- materi Pelatihan. Evaluasi dan snapshot per materi lama tetap immutable.

alter table public.collective_evaluations
  add column if not exists evaluation_scope text not null default 'material';

alter table public.collective_evaluations
  drop constraint if exists collective_evaluations_scope_check;
alter table public.collective_evaluations
  add constraint collective_evaluations_scope_check
  check (evaluation_scope in ('material', 'combined'));

-- Evaluasi per materi tetap unik per versi. Baris combined tidak memakai
-- rubric_version_id, sehingga memerlukan constraint terpisah.
drop index if exists collective_evaluations_event_participant_version_key;
create unique index collective_evaluations_event_participant_version_key
  on public.collective_evaluations (event_id, participant_id, rubric_version_id)
  nulls not distinct
  where evaluation_scope = 'material';

drop index if exists collective_evaluations_combined_event_participant_key;
create unique index collective_evaluations_combined_event_participant_key
  on public.collective_evaluations (event_id, participant_id)
  where evaluation_scope = 'combined';

-- Finalisasi: mode material memakai aturan lama. Mode combined memeriksa
-- bahwa overall.score adalah rata-rata nilai materi, bukan penjumlahan bobot
-- aspek dalam satu versi rubrik.
create or replace function public.finalize_collective_evaluation(
  target_evaluation_id uuid, target_decision text, target_rationale text,
  target_framework_versions jsonb, target_rubric_versions jsonb, target_rating_ids jsonb, target_snapshot jsonb, target_private_sources jsonb
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare target_event uuid; target_participant uuid; target_scope text; created_snapshot uuid; policy_minimum numeric; total_weight numeric; computed_overall numeric; computed_combined numeric; aspect jsonb; next_revision integer;
begin
  select e.event_id,e.participant_id,e.evaluation_scope into target_event,target_participant,target_scope
  from public.collective_evaluations e where e.id=target_evaluation_id and e.status='draft';
  if target_event is null or not public.is_assessment_moderator(target_event) then
    raise exception 'Evaluasi draf tidak ditemukan atau akun tidak berwenang.' using errcode='42501';
  end if;
  if target_decision not in ('pass','not_pass','further_discussion') or char_length(trim(target_rationale))<10 then
    raise exception 'Keputusan dan alasan minimal 10 karakter wajib diisi.';
  end if;
  if jsonb_typeof(target_snapshot)<>'object' or target_snapshot->'overall'->>'status'<>'ready_for_collective_evaluation' then
    raise exception 'Coverage belum memadai; hasil tetap provisional dan belum dapat difinalisasi.';
  end if;
  if jsonb_typeof(target_private_sources)<>'object' or jsonb_typeof(target_snapshot->'aspects')<>'array' then
    raise exception 'Struktur snapshot atau sumber privat tidak valid.';
  end if;
  select minimum_coverage into policy_minimum from public.assessment_scoring_policies where id=true;
  if target_scope='combined' then
    if coalesce(target_snapshot->>'aggregationMode','')<>'material_average'
       or jsonb_typeof(target_snapshot->'materialScores')<>'array'
       or coalesce(jsonb_array_length(target_snapshot->'materialScores'),0)=0 then
      raise exception 'Snapshot gabungan harus memuat daftar nilai per materi.';
    end if;
    if target_snapshot->'overall'->>'score' is null then
      raise exception 'Nilai akhir gabungan belum tersedia.';
    end if;
    select avg((m->>'score')::numeric) into computed_combined
    from jsonb_array_elements(target_snapshot->'materialScores') m
    where jsonb_typeof(m->'score')='number';
    if computed_combined is null
       or abs(computed_combined-(target_snapshot->'overall'->>'score')::numeric)>0.02 then
      raise exception 'Nilai akhir gabungan harus merupakan rata-rata nilai materi.';
    end if;
  else
    select coalesce(sum((a->>'weight')::numeric),0),
           sum(((a->>'score')::numeric/5)*(a->>'weight')::numeric)
      into total_weight,computed_overall
      from jsonb_array_elements(target_snapshot->'aspects') a;
    if total_weight not between 99.999 and 100.001 or computed_overall is null
       or abs(computed_overall-(target_snapshot->'overall'->>'score')::numeric)>0.02 then
      raise exception 'Bobot atau nilai keseluruhan snapshot tidak sesuai rumus.';
    end if;
    for aspect in select value from jsonb_array_elements(target_snapshot->'aspects') loop
      if coalesce((aspect->>'valid')::boolean,false) is not true
         or coalesce((aspect->>'coverage')::numeric,0)<policy_minimum
         or (aspect->>'score') is null then
        raise exception 'Setiap aspek harus memenuhi coverage minimum sebelum finalisasi.';
      end if;
    end loop;
  end if;
  if jsonb_typeof(coalesce(target_rating_ids,'[]'::jsonb))<>'array'
     or exists(select 1 from jsonb_array_elements_text(coalesce(target_rating_ids,'[]'::jsonb)) x(id)
       where not exists(select 1 from public.assessment_ratings r join public.assessment_submissions s on s.id=r.submission_id
         where r.id=(x.id)::uuid and r.participant_id=target_participant and s.participant_id=target_participant
           and s.status in ('submitted','finalized') and exists(select 1 from public.rubric_versions v where v.id=s.rubric_version_id and v.event_id=target_event))) then
    raise exception 'Referensi nilai sumber tidak valid.';
  end if;
  if exists(select 1 from public.assessment_moderations m where m.event_id=target_event and m.participant_id=target_participant and m.status not in ('reviewed','resolved')
      and m.rubric_version_id = any(array(select jsonb_array_elements_text(target_rubric_versions))::uuid[])) then
    raise exception 'Masih ada perbedaan skor yang belum dimoderasi.';
  end if;
  if exists(
    select 1 from public.get_event_assessment_summary(target_event,target_participant) a
    where a.participant_id=target_participant and a.review_status='needs_review'
      and exists(
        select 1 from unnest(a.source_rubric_version_ids) sv(id)
        join jsonb_array_elements_text(target_rubric_versions) tv on tv.value::uuid = sv.id
      )
      and not exists(
        select 1 from public.assessment_moderations m
        join public.rubric_indicators ri on ri.id=m.indicator_id
        where m.event_id=target_event and m.participant_id=target_participant
          and coalesce(ri.competency_indicator_id,ri.id)=a.indicator_id
          and m.rubric_version_id=any(a.source_rubric_version_ids)
          and m.status in ('reviewed','resolved')
      )
  ) then raise exception 'Semua perbedaan skor yang melewati ambang harus dimoderasi.'; end if;
  update public.collective_evaluations set status='finalized',graduation_decision=target_decision,
    decision_rationale=target_rationale,updated_by=auth.uid()
    where id=target_evaluation_id and status='draft';
  select coalesce(max(s.revision),0)+1 into next_revision from public.assessment_snapshots s where s.collective_evaluation_id = target_evaluation_id;
  insert into public.assessment_snapshots(event_id,participant_id,collective_evaluation_id,revision,framework_version_ids,rubric_version_ids,source_rating_ids,snapshot_data,finalized_by)
  values(target_event,target_participant,target_evaluation_id,next_revision,coalesce(target_framework_versions,'[]'::jsonb),
    coalesce(target_rubric_versions,'[]'::jsonb),coalesce(target_rating_ids,'[]'::jsonb),target_snapshot,auth.uid())
  returning id into created_snapshot;
  insert into public.assessment_snapshot_private_sources(snapshot_id,private_payload)
  values(created_snapshot,coalesce(target_private_sources,'{}'::jsonb));
  return created_snapshot;
end $$;

revoke all on function public.finalize_collective_evaluation(uuid,text,text,jsonb,jsonb,jsonb,jsonb,jsonb) from public;
revoke all on function public.finalize_collective_evaluation(uuid,text,text,jsonb,jsonb,jsonb,jsonb,jsonb) from anon;
grant execute on function public.finalize_collective_evaluation(uuid,text,text,jsonb,jsonb,jsonb,jsonb,jsonb) to authenticated;

-- Halaman Laporan: satu baris per peserta. Snapshot gabungan diutamakan;
-- snapshot per materi lama dipakai sebagai cadangan historis.
drop function if exists public.get_event_report_rows(uuid);
create or replace function public.get_event_report_rows(target_event_id uuid)
returns table(
  participant_id uuid,
  display_name text,
  student_number text,
  group_name text,
  major text,
  commissariat text,
  account_linked boolean,
  snapshot_id uuid,
  snapshot_data jsonb,
  rubric_version_ids jsonb,
  framework_version_ids jsonb,
  finalized_at timestamptz,
  published_at timestamptz,
  publication_revision integer,
  evaluator_names text,
  approver_name text,
  approved_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (public.is_admin_system()
    or exists(select 1 from public.profiles p
              where p.id = (select auth.uid()) and p.role = 'bidang_kader')
    or public.is_assessment_moderator(target_event_id)) then
    raise exception 'Akses laporan kegiatan ditolak.' using errcode = '42501';
  end if;

  return query
    select p.id,
           p.display_name,
           p.student_number,
           p.group_name,
           p.major,
           p.commissariat,
           p.account_user_id is not null,
           s.id,
           case when public.is_admin_system() or public.is_assessment_moderator(target_event_id)
                then s.snapshot_data else null::jsonb end,
           s.rubric_version_ids,
           s.framework_version_ids,
           s.finalized_at,
           pub.published_at,
           pub.revision,
           coalesce((
             select string_agg(distinct r.observer_name, ', ' order by r.observer_name)
             from public.assessment_ratings r
             where r.id = any(
               coalesce(
                 (select array_agg((item #>> '{}')::uuid)
                  from jsonb_array_elements(s.source_rating_ids) item),
                 '{}'::uuid[]
               )
             )
           ), 'Belum tercatat'),
           (select pr.display_name from public.profiles pr where pr.id = pub.published_by),
           pub.published_at
    from public.participants p
    left join lateral (
      select snap.*
      from public.assessment_snapshots snap
      where snap.event_id = p.event_id
        and snap.participant_id = p.id
      order by coalesce((snap.snapshot_data->>'aggregationMode') = 'material_average', false) desc,
               snap.finalized_at desc nulls last
      limit 1
    ) s on true
    left join public.assessment_report_publications pub
      on pub.snapshot_id = s.id
    where p.event_id = target_event_id
    order by p.display_name;
end $$;

revoke all on function public.get_event_report_rows(uuid) from public;
revoke all on function public.get_event_report_rows(uuid) from anon;
grant execute on function public.get_event_report_rows(uuid) to authenticated;

comment on function public.finalize_collective_evaluation(uuid,text,text,jsonb,jsonb,jsonb,jsonb,jsonb) is
  'Finalisasi evaluasi per materi atau evaluasi gabungan seluruh materi Pelatihan.';
comment on function public.get_event_report_rows(uuid) is
  'Laporan kegiatan satu baris per peserta, mengutamakan snapshot gabungan materi Pelatihan.';
