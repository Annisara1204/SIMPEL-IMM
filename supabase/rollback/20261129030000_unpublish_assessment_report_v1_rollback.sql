-- Rollback pembatalan penerbitan rapor.
drop function if exists public.unpublish_assessment_report(uuid);

delete from public.assessment_report_publication_audit where action='unpublished';

alter table public.assessment_report_publication_audit
  drop constraint if exists assessment_report_publication_audit_action_check;
alter table public.assessment_report_publication_audit
  add constraint assessment_report_publication_audit_action_check
  check (action = any (array['published','republished']));
