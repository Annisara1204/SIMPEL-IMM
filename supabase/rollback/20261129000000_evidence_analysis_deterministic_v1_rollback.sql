-- Rollback untuk 20261129000000_evidence_analysis_deterministic_v1.sql
-- Hanya jalankan bila migrasi belum dipakai untuk menyimpan hasil.
-- Menghapus tabel akan menghapus riwayat analisis; minta keputusan pemilik.

drop trigger if exists evidence_analysis_run_guard on public.evidence_analysis_runs;
drop function if exists public.evidence_analysis_run_guard();

alter table public.collective_evaluations
  drop column if exists evidence_summary_approved_at,
  drop column if exists evidence_summary_approved_by,
  drop column if exists evidence_summary_run_id,
  drop column if exists evidence_summary;

drop table if exists public.evidence_analysis_participant_drafts;
drop table if exists public.evidence_analysis_quotes;
drop table if exists public.evidence_analysis_codes;
drop table if exists public.evidence_analysis_runs;
