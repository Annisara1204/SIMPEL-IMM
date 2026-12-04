-- Kembalikan kontrak lama: satu baris per penilai dengan target penuh.
drop function if exists public.get_event_assessment_progress(uuid);

create or replace function public.get_event_assessment_progress(target_event_id uuid)
returns table(observer_id uuid,observer_name text,expected_submissions integer,draft_count integer,submitted_count integer,finalized_count integer,incomplete_count integer)
language plpgsql stable security definer set search_path='' as $$
begin
  if not (public.is_admin_system() or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='bidang_kader') or public.is_assessment_moderator(target_event_id)) then
    raise exception 'Akses monitoring progres ditolak.' using errcode='42501';
  end if;
  return query
  with evaluators as (
    select oa.observer_id as user_id from public.observer_assignments oa where oa.event_id=target_event_id
    union select ia.instructor_id from public.instructor_event_assignments ia where ia.event_id=target_event_id and ia.position in ('mot','vice_mot','master_observer','vice_observer')
  ), expected as (
    select count(*)::integer as slots from public.participants p
    cross join public.rubric_versions v where p.event_id=target_event_id and v.event_id=target_event_id and v.status='active'
  ), counts as (
    select s.observer_id,count(*) filter(where s.status='draft')::integer as drafts,
      count(*) filter(where s.status='submitted')::integer as submitted,
      count(*) filter(where s.status='finalized')::integer as finalized
    from public.assessment_submissions s join public.rubric_versions v on v.id=s.rubric_version_id and v.status='active'
    where s.rubric_version_id in(select v.id from public.rubric_versions v where v.event_id=target_event_id and v.status='active')
    group by s.observer_id
  )
  select ev.user_id,coalesce(profile.display_name,'Akun penilai'),e.slots,coalesce(c.drafts,0),coalesce(c.submitted,0),coalesce(c.finalized,0),greatest(e.slots-coalesce(c.drafts,0)-coalesce(c.submitted,0)-coalesce(c.finalized,0),0)
  from evaluators ev cross join expected e left join counts c on c.observer_id=ev.user_id
    left join public.profiles profile on profile.id=ev.user_id order by profile.display_name;
end $$;

revoke all on function public.get_event_assessment_progress(uuid) from public;
revoke all on function public.get_event_assessment_progress(uuid) from anon;
grant execute on function public.get_event_assessment_progress(uuid) to authenticated;
