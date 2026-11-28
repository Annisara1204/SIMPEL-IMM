-- Sumber data peringkat peserta: hanya snapshot final dan hanya peserta
-- kegiatan yang ditugaskan. Tidak mengembalikan bukti, catatan, atau data
-- snapshot selain skor keseluruhan dan versi rubrik sumber.

create or replace function public.get_ranking_sources(target_event_id uuid)
returns table (
  participant_id uuid,
  display_name text,
  commissariat text,
  rubric_version_ids uuid[],
  score numeric,
  finalized_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
declare
  caller_role text;
begin
  select p.role into caller_role from public.profiles p where p.id=(select auth.uid());
  if caller_role not in ('admin_system','observer','instruktur') then
    raise exception 'Akses peringkat peserta ditolak.' using errcode='42501';
  end if;
  if caller_role='observer' and not exists (
    select 1 from public.observer_assignments a
    where a.event_id=target_event_id and a.observer_id=(select auth.uid())
  ) then
    raise exception 'Kegiatan ini tidak ditugaskan kepada akun Anda.' using errcode='42501';
  end if;
  if caller_role='instruktur' and not exists (
    select 1 from public.instructor_event_assignments a
    where a.event_id=target_event_id and a.instructor_id=(select auth.uid())
  ) then
    raise exception 'Kegiatan ini tidak ditugaskan kepada akun Anda.' using errcode='42501';
  end if;

  return query
  select p.id,
         p.display_name,
         coalesce(p.commissariat, ''),
         (select array_agg(value::uuid)
          from jsonb_array_elements_text(s.rubric_version_ids) as value),
         (s.snapshot_data->'overall'->>'score')::numeric,
         s.finalized_at
  from public.participants p
  join public.assessment_snapshots s
    on s.participant_id=p.id and s.event_id=target_event_id
  where p.event_id=target_event_id
    and s.finalized_at is not null
    and s.snapshot_data->'overall'->>'score' is not null;
end $$;

revoke all on function public.get_ranking_sources(uuid) from public, anon;
grant execute on function public.get_ranking_sources(uuid) to authenticated;

comment on function public.get_ranking_sources(uuid) is
  'Sumber peringkat peserta: snapshot final, tanpa bukti, catatan, atau skor individual Observer.';
