import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Flag kesiapan untuk kartu pengingat dashboard. Semua data berasal dari
 * tabel/RPC yang sudah ada dan tetap dibatasi RLS sesuai peran.
 */
export async function getDashboardReadinessFlags(
  supabase: SupabaseClient,
  role: string,
  userId: string,
): Promise<Record<string, boolean>> {
  const flags: Record<string, boolean> = {};

  if (role === "observer" || role === "instruktur") {
    const column = role === "observer" ? "observer_id" : "instructor_id";
    const table =
      role === "observer"
        ? "observer_assignments"
        : "instructor_event_assignments";
    const { data } = await supabase
      .from(table)
      .select("id")
      .eq(column, userId)
      .limit(1);
    flags.no_event_assignment = !data?.length;
  }

  if (role === "admin_system" || role === "instruktur") {
    const [{ data: evaluations }, { data: snapshots }, { data: publications }] =
      await Promise.all([
        supabase
          .from("collective_evaluations")
          .select("id")
          .eq("status", "draft")
          .not("graduation_decision", "is", null),
        supabase
          .from("assessment_snapshots")
          .select("id")
          .not("finalized_at", "is", null),
        supabase.from("assessment_report_publications").select("snapshot_id"),
      ]);
    flags.evaluation_waiting_finalize = (evaluations ?? []).length > 0;
    const published = new Set(
      (publications ?? []).map((item) => String(item.snapshot_id ?? "")),
    );
    flags.report_waiting_publish = (snapshots ?? []).some(
      (item) => !published.has(String(item.id)),
    );
  }

  return flags;
}
