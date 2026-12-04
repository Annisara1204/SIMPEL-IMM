-- Progres penilaian cukup satu peran: Observer ATAU Instruktur.
-- Sebelumnya setiap penilai diberi target participants × active rubric versions,
-- sehingga dua penugasan terkesan dua target wajib. Sekarang satu slot
-- (peserta × versi rubrik aktif) dihitung sekali bila ada pengisian dari
-- penilai mana pun yang ditugaskan.

drop function if exists public.get_event_assessment_progress(uuid);

create or replace function public.get_event_assessment_progress(target_event_id uuid)
returns table(
  evaluator_count integer,
  expected_submissions integer,
  draft_count integer,
  submitted_count integer,
  finalized_count integer,
  incomplete_count integer
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (
    public.is_admin_system()
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'bidang_kader'
    )
    or public.is_assessment_moderator(target_event_id)
  ) then
    raise exception 'Akses monitoring progres ditolak.' using errcode = '42501';
  end if;

  return query
  with evaluators as (
    select oa.observer_id as user_id
    from public.observer_assignments oa
    where oa.event_id = target_event_id
    union
    select ia.instructor_id as user_id
    from public.instructor_event_assignments ia
    where ia.event_id = target_event_id
      and ia.position in ('mot', 'vice_mot', 'master_observer', 'vice_observer')
  ), slots as (
    select p.id as participant_id, v.id as rubric_version_id
    from public.participants p
    cross join public.rubric_versions v
    where p.event_id = target_event_id
      and v.event_id = target_event_id
      and v.status = 'active'
  ), slot_state as (
    select
      sl.participant_id,
      sl.rubric_version_id,
      coalesce(max(case when s.status = 'draft' then 1 else 0 end), 0) as has_draft,
      coalesce(max(case when s.status in ('submitted', 'finalized') then 1 else 0 end), 0) as has_submitted,
      coalesce(max(case when s.status = 'finalized' then 1 else 0 end), 0) as has_finalized
    from slots sl
    left join public.assessment_submissions s
      on s.participant_id = sl.participant_id
      and s.rubric_version_id = sl.rubric_version_id
      and s.observer_id in (select user_id from evaluators)
    group by sl.participant_id, sl.rubric_version_id
  )
  select
    (select count(*)::integer from evaluators),
    (select count(*)::integer from slots),
    count(*) filter (where has_draft = 1 and has_submitted = 0)::integer,
    count(*) filter (where has_submitted = 1)::integer,
    count(*) filter (where has_finalized = 1)::integer,
    count(*) filter (where has_draft = 0 and has_submitted = 0)::integer
  from slot_state;
end $$;

revoke all on function public.get_event_assessment_progress(uuid) from public;
revoke all on function public.get_event_assessment_progress(uuid) from anon;
grant execute on function public.get_event_assessment_progress(uuid) to authenticated;

comment on function public.get_event_assessment_progress(uuid) is
  'Satu baris progres per kegiatan. Target adalah slot unik peserta × rubrik aktif; satu slot dihitung terisi bila Observer atau Instruktur yang ditugaskan mengisinya.';
