-- Pembatalan penerbitan rapor: mencabut publikasi tanpa menyentuh snapshot
-- final yang immutable. Jejak tetap disimpan di tabel audit.

alter table public.assessment_report_publication_audit
  drop constraint if exists assessment_report_publication_audit_action_check;
alter table public.assessment_report_publication_audit
  add constraint assessment_report_publication_audit_action_check
  check (action = any (array['published','republished','unpublished']));

create or replace function public.unpublish_assessment_report(target_snapshot_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  pub record;
begin
  select event_id, participant_id, published_by, published_at, revision into pub
  from public.assessment_report_publications
  where snapshot_id = target_snapshot_id;
  if not found then
    raise exception 'Rapor tidak sedang diterbitkan.';
  end if;
  if not (public.is_admin_system() or public.is_assessment_moderator(pub.event_id)) then
    raise exception 'Akun tidak berwenang membatalkan penerbitan rapor.' using errcode='42501';
  end if;
  delete from public.assessment_report_publications
  where snapshot_id = target_snapshot_id;
  insert into public.assessment_report_publication_audit
    (snapshot_id,event_id,participant_id,action,actor_id,publication_revision)
  values
    (target_snapshot_id,pub.event_id,pub.participant_id,'unpublished',
     (select auth.uid()),pub.revision);
  return true;
end $$;
revoke all on function public.unpublish_assessment_report(uuid) from public;
revoke all on function public.unpublish_assessment_report(uuid) from anon;
grant execute on function public.unpublish_assessment_report(uuid) to authenticated;
