-- Fungsi pemicu internal tidak boleh bisa dipanggil publik/anon.
-- Melengkapi migrasi 20261129000000 yang membuat fungsi tersebut.
revoke all on function public.evidence_analysis_run_guard() from public, anon;
