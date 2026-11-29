"use server";
import { sessionLoginUrl } from "@/lib/session-login";
import { runAction } from "@/lib/action-error";
import { uuidPattern } from "@/lib/validation";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { asRow, asRows, firstRelated } from "@/lib/relations";
import { requireModerator } from "@/lib/authorization";
import {
  buildMaterialRecap,
  type MaterialRecapItem,
  type MaterialRecapVersion,
} from "@/lib/material-recap";
import type {
  AssessmentSummaryRow,
  ReportSnapshotData,
} from "@/lib/supabase-rows";
import { isAssessmentSummaryRow } from "@/lib/row-guards";

type MaterialVersionRow = {
  id: string;
  version: number;
  rubric_materials?: { name: string } | { name: string }[] | null;
  rubric_assessment_types?: { name: string } | { name: string }[] | null;
};

async function currentUser() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect(await sessionLoginUrl());
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  return { supabase, userId, role: profile?.role ?? null };
}

async function assertEventActive(
  supabase: Awaited<ReturnType<typeof createClient>>,
  eventId: string,
) {
  const { data: event, error } = await supabase
    .from("events")
    .select("archived_at")
    .eq("id", eventId)
    .maybeSingle();
  if (error || !event)
    throw new Error("Kegiatan tidak ditemukan atau akses ditolak.");
  if (event.archived_at)
    throw new Error("Kegiatan sudah diarsipkan. Pulihkan terlebih dahulu.");
}

async function publishReportImpl(formData: FormData) {
  const snapshotId = String(formData.get("snapshotId") ?? "");
  if (!uuidPattern.test(snapshotId))
    throw new Error("Snapshot rapor tidak valid.");
  const { supabase, role } = await currentUser();
  if (!["admin_system", "instruktur"].includes(role ?? ""))
    throw new Error("Akun tidak berwenang menerbitkan rapor.");
  const { data: snapshot } = await supabase
    .from("assessment_snapshots")
    .select("event_id")
    .eq("id", snapshotId)
    .maybeSingle();
  if (!snapshot) throw new Error("Snapshot rapor tidak ditemukan.");
  await assertEventActive(supabase, snapshot.event_id);
  await requireModerator(snapshot.event_id);
  const { error } = await supabase.rpc("publish_assessment_report", {
    target_snapshot_id: snapshotId,
  });
  if (error) throw new Error("Rapor gagal diterbitkan.");
  revalidatePath("/dashboard/laporan");
}

async function assignParticipantAccountImpl(formData: FormData) {
  const participantId = String(formData.get("participantId") ?? "");
  const rawUserId = String(formData.get("userId") ?? "");
  const userId = rawUserId || null;
  if (!uuidPattern.test(participantId) || (userId && !uuidPattern.test(userId)))
    throw new Error("Akun peserta tidak valid.");
  const { supabase, role } = await currentUser();
  if (role !== "admin_system")
    throw new Error(
      "Hanya Admin Sistem yang dapat menghubungkan akun peserta.",
    );
  const { data: participant } = await supabase
    .from("participants")
    .select("event_id")
    .eq("id", participantId)
    .maybeSingle();
  if (!participant) throw new Error("Peserta tidak ditemukan.");
  await assertEventActive(supabase, participant.event_id);
  const { error } = await supabase.rpc("assign_participant_account", {
    target_participant_id: participantId,
    target_user_id: userId,
  });
  if (error) throw new Error("Pengaitan akun peserta gagal.");
  revalidatePath("/dashboard/laporan");
}

export async function auditReportExport(input: {
  eventId: string;
  exportType:
    | "individual_pdf"
    | "bulk_pdf"
    | "assessment_excel"
    | "observer_excel"
    | "event_report_pdf";
  filters?: Record<string, string>;
}) {
  if (
    !input ||
    !uuidPattern.test(input.eventId) ||
    ![
      "individual_pdf",
      "bulk_pdf",
      "assessment_excel",
      "observer_excel",
      "event_report_pdf",
    ].includes(input.exportType)
  )
    throw new Error("Permintaan ekspor tidak valid.");
  const { supabase, userId, role } = await currentUser();
  let isAssignedCoordinator = false;
  if (role === "instruktur") {
    const { data: assignment } = await supabase
      .from("instructor_event_assignments")
      .select("instructor_id")
      .eq("event_id", input.eventId)
      .eq("instructor_id", userId)
      .in("position", ["mot", "vice_mot", "master_observer", "vice_observer"])
      .limit(1)
      .maybeSingle();
    isAssignedCoordinator = assignment !== null;
  }
  if (
    role !== "admin_system" &&
    !isAssignedCoordinator &&
    !(role === "peserta" && input.exportType === "individual_pdf")
  )
    throw new Error("Akun tidak berwenang mengekspor laporan kegiatan.");
  await assertEventActive(supabase, input.eventId);
  const { error } = await supabase.rpc("record_assessment_export", {
    target_event_id: input.eventId,
    target_export_type: input.exportType,
    target_filters: input.filters ?? {},
  });
  if (error) throw new Error("Audit ekspor gagal disimpan.");
}

/**
 * Snapshot penuh untuk PDF/ZIP. Halaman Laporan mengirim hanya DTO ringkas;
 * fungsi dipanggil saat ekspor. Akses diperiksa di aplikasi lewat
 * is_assessment_moderator per kegiatan, selain RLS tabel assessment_snapshots.
 */
export async function loadReportSnapshots(
  snapshotIds: string[],
): Promise<Record<string, ReportSnapshotData>> {
  const ids = [...new Set(snapshotIds.filter((id) => uuidPattern.test(id)))];
  if (!ids.length) return {};
  const supabase = await createClient();
  const { data } = await supabase
    .from("assessment_snapshots")
    .select("id,event_id,snapshot_data")
    .in("id", ids);
  const eventIds = [...new Set((data ?? []).map((row) => row.event_id))];
  for (const eventId of eventIds) {
    const { data: allowed, error } = await supabase.rpc(
      "is_assessment_moderator",
      { target_event_id: eventId },
    );
    if (error || allowed !== true)
      throw new Error("Rapor kegiatan ini tidak dapat dibuka oleh akun Anda.");
  }
  const { data: events } = eventIds.length
    ? await supabase.from("events").select("id,archived_at").in("id", eventIds)
    : { data: [] };
  const archivedIds = new Set(
    (events ?? [])
      .filter((event) => event.archived_at)
      .map((event) => event.id),
  );
  const result: Record<string, ReportSnapshotData> = {};
  for (const row of data ?? []) {
    if (!archivedIds.has(row.event_id)) {
      const snapshot = asRow<ReportSnapshotData>(
        row.snapshot_data,
        (value) =>
          "schemaVersion" in value ||
          "aspects" in value ||
          "indicators" in value,
      );
      if (snapshot) result[row.id] = snapshot;
    }
  }
  return result;
}

/**
 * Rekap nilai per materi untuk PDF. Angka final diambil dari snapshot
 * Published; materi lain dihitung dari agregat penilaian dan diberi status
 * sementara. Tidak pernah mengirim bukti, catatan privat, atau skor mentah.
 */
export async function loadMaterialRecaps(
  eventId: string,
  participantIds: string[],
): Promise<Record<string, MaterialRecapItem[]>> {
  if (!uuidPattern.test(eventId)) throw new Error("Kegiatan tidak valid.");
  const ids = [
    ...new Set(participantIds.filter((id) => uuidPattern.test(id))),
  ].slice(0, 200);
  if (!ids.length) return {};
  const { supabase } = await currentUser();
  const { data: allowed, error: allowedError } = await supabase.rpc(
    "is_assessment_moderator",
    { target_event_id: eventId },
  );
  if (allowedError || allowed !== true)
    throw new Error(
      "Rekap materi kegiatan ini tidak dapat dibuka oleh akun Anda.",
    );
  await assertEventActive(supabase, eventId);
  const [
    { data: versionsRaw },
    { data: summaryRows, error: summaryError },
    { data: policy },
    { data: publications },
  ] = await Promise.all([
    supabase
      .from("rubric_versions")
      .select(
        "id,version,stage,status,rubric_materials(name),rubric_assessment_types(name)",
      )
      .eq("event_id", eventId)
      .eq("status", "active")
      .eq("stage", "training"),
    supabase.rpc("get_event_assessment_summary", {
      target_event_id: eventId,
      target_participant_id: null,
    }),
    supabase
      .from("assessment_scoring_policies")
      .select("minimum_coverage")
      .eq("id", true)
      .maybeSingle(),
    supabase
      .from("assessment_report_publications")
      .select("snapshot_id,published_at")
      .eq("event_id", eventId)
      .in("participant_id", ids),
  ]);
  if (summaryError)
    throw new Error("Rekap penilaian belum tersedia untuk kegiatan ini.");
  const versions: MaterialRecapVersion[] = asRows<MaterialVersionRow>(
    versionsRaw,
    (row) => typeof row.id === "string" && typeof row.version === "number",
  ).map((row) => ({
    id: row.id,
    version: Number(row.version),
    name: firstRelated(row.rubric_materials)?.name ?? "Materi",
    typeName: firstRelated(row.rubric_assessment_types)?.name ?? null,
  }));
  const snapshotIds = [
    ...new Set(
      [...(publications ?? [])]
        .sort(
          (a, b) =>
            new Date(b.published_at ?? 0).getTime() -
            new Date(a.published_at ?? 0).getTime(),
        )
        .map((item) => String(item.snapshot_id ?? ""))
        .filter((id) => uuidPattern.test(id)),
    ),
  ];
  const { data: publishedSnapshots } = snapshotIds.length
    ? await supabase
        .from("assessment_snapshots")
        .select("id,participant_id,rubric_version_ids,snapshot_data")
        .in("id", snapshotIds)
    : { data: [] };
  const finals = new Map<
    string,
    {
      rubric_version_ids: string[] | null;
      snapshot_data: ReportSnapshotData | null;
    }[]
  >();
  for (const row of publishedSnapshots ?? []) {
    const participantId = String(row.participant_id ?? "");
    if (!ids.includes(participantId)) continue;
    const snapshot = asRow<ReportSnapshotData>(
      row.snapshot_data,
      (value) => "schemaVersion" in value || "aspects" in value,
    );
    const list = finals.get(participantId) ?? [];
    list.push({
      rubric_version_ids: Array.isArray(row.rubric_version_ids)
        ? row.rubric_version_ids.map(String)
        : null,
      snapshot_data: snapshot,
    });
    finals.set(participantId, list);
  }
  const minimumCoverage = Number(policy?.minimum_coverage ?? 80);
  const summary = asRows<AssessmentSummaryRow>(
    summaryRows ?? [],
    isAssessmentSummaryRow,
  );
  const result: Record<string, MaterialRecapItem[]> = {};
  for (const participantId of ids)
    result[participantId] = buildMaterialRecap({
      summaryRows: summary.filter(
        (row) => row.participant_id === participantId,
      ),
      versions,
      minimumCoverage,
      finalSnapshots: finals.get(participantId) ?? [],
    });
  return result;
}

export async function publishReport(formData: FormData) {
  return runAction(
    "/dashboard/laporan",
    formData,
    (data) => publishReportImpl(data),
    ["eventId", "snapshotId", "participantId"],
  );
}

async function unpublishReportImpl(formData: FormData) {
  const snapshotId = String(formData.get("snapshotId") ?? "");
  if (!uuidPattern.test(snapshotId))
    throw new Error("Snapshot rapor tidak valid.");
  const { supabase } = await currentUser();
  const { data: snapshot } = await supabase
    .from("assessment_snapshots")
    .select("event_id,participant_id")
    .eq("id", snapshotId)
    .maybeSingle();
  if (!snapshot) throw new Error("Snapshot rapor tidak ditemukan.");
  await assertEventActive(supabase, snapshot.event_id);
  const { error } = await supabase.rpc("unpublish_assessment_report", {
    target_snapshot_id: snapshotId,
  });
  if (error)
    throw new Error(
      "Penerbitan rapor gagal dibatalkan. Hanya Admin Sistem atau koordinator kegiatan yang dapat membatalkannya.",
    );
  revalidatePath("/dashboard/laporan");
}

export async function unpublishReport(formData: FormData) {
  return runAction(
    "/dashboard/laporan",
    formData,
    (data) => unpublishReportImpl(data),
    ["eventId", "snapshotId", "participantId"],
  );
}

export async function assignParticipantAccount(formData: FormData) {
  return runAction(
    "/dashboard/laporan",
    formData,
    (data) => assignParticipantAccountImpl(data),
    ["eventId", "snapshotId", "participantId"],
  );
}
