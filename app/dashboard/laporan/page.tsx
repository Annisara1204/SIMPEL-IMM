import { sessionLoginUrl } from "@/lib/session-login";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Phase7ReportWorkspace } from "@/components/phase7-report-workspace";
import { getReadinessNotices } from "@/lib/readiness-server";
import { ReadinessNotices } from "@/components/readiness-notices";
import {
  assignParticipantAccount,
  publishReport,
  unpublishReport,
} from "./actions";
import { asRow, asRows, firstRelated, relatedRows } from "@/lib/relations";
import { stageLabel } from "@/lib/stage-labels";
import { isEventModerator } from "@/lib/moderation-access";
import { isEventReportRow } from "@/lib/supabase-rows";
import type {
  AssessmentProgressRow,
  CompetencyFrameworkVersionJoined,
  EventReportRow,
  EventRow,
  ParticipantReport,
  PrivateSourceRow,
  RubricVersionJoined,
} from "@/lib/supabase-rows";
import { DataUnavailable } from "@/components/data-unavailable";
import {
  compactReportSnapshot,
  compactReportSummarySnapshot,
} from "@/lib/report-snapshot-dto";
import { cleanMaterialLabel } from "@/lib/material-label";

type Props = {
  searchParams: Promise<{
    eventId?: string | string[];
    participantId?: string | string[];
    snapshotId?: string | string[];
    published?: string | string[];
  }>;
};
const one = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function ReportingPage({ searchParams }: Props) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return (
      <div className="state-page">
        <h1>Laporan belum dikonfigurasi</h1>
        <DataUnavailable />
      </div>
    );
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect(await sessionLoginUrl());
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  const role = profile?.role ?? "";
  const params = await searchParams;
  const requestedEventId = one(params.eventId);
  const participantId = one(params.participantId);
  if (role === "peserta") {
    const { data, error } = await supabase.rpc(
      "get_my_published_assessment_report",
    );
    const report = asRow<ParticipantReport>(
      data,
      (row) =>
        typeof row.snapshot_id === "string" &&
        typeof row.event === "object" &&
        row.event !== null &&
        typeof row.participant === "object" &&
        row.participant !== null,
    );
    return (
      <Phase7ReportWorkspace
        role={role}
        participantReport={report}
        reportError={
          error?.code === "P0002"
            ? "Rapor belum diterbitkan untuk akun Anda."
            : error
              ? "Rapor belum dapat dimuat. Periksa migration Fase 7."
              : null
        }
      />
    );
  }
  if (!["admin_system", "bidang_kader", "instruktur"].includes(role))
    redirect("/dashboard");
  const { data: events } = await supabase
    .from("events")
    .select("id,name,theme,organizer,commissariat,location,starts_on,ends_on")
    .is("archived_at", null)
    .order("starts_on", { ascending: false });
  const selectedEvent =
    (events ?? []).find((item) => item.id === requestedEventId) ??
    events?.[0] ??
    null;
  if (!selectedEvent)
    return (
      <div className="users-page">
        <h1>Laporan &amp; Rapor</h1>
        <DataUnavailable />
      </div>
    );
  const moderator = await isEventModerator(supabase, selectedEvent.id);
  const canManage = role === "admin_system" || moderator === true;
  if (role === "instruktur" && !canManage) redirect("/dashboard?reason=akses");
  const { data: rows, error: reportError } = await supabase.rpc(
    "get_event_report_rows",
    { target_event_id: selectedEvent.id },
  );
  const reportRows = asRows<EventReportRow>(rows, isEventReportRow).map(
    (row) => ({
      ...row,
      snapshot_data:
        role === "bidang_kader"
          ? compactReportSummarySnapshot(row.snapshot_data)
          : compactReportSnapshot(row.snapshot_data),
    }),
  );
  const rubricVersionIds = reportRows
    .flatMap((row) => row.rubric_version_ids ?? [])
    .filter((id) => typeof id === "string");
  const frameworkIds = [
    ...new Set(
      reportRows
        .flatMap((row) => row.framework_version_ids ?? [])
        .filter((id: string) => typeof id === "string"),
    ),
  ];
  const canViewPrivate = role === "admin_system" || moderator === true;
  const [
    versionsRes,
    frameworkVersionsRawRes,
    candidateAccountsRes,
    privateSourcesRes,
    observerProgressRes,
    instructorAssignmentsRes,
  ] = await Promise.all([
    rubricVersionIds.length
      ? supabase
          .from("rubric_versions")
          .select(
            "id,version,stage,material_id,competency_framework_version_id,rubric_materials(name),rubric_aspects(rubric_indicator_aspects(rubric_indicators(id,name,competency_indicator_id)))",
          )
          .in("id", [...new Set(rubricVersionIds)])
      : { data: [] },
    frameworkIds.length
      ? supabase
          .from("competency_framework_versions")
          .select("id,version,competency_frameworks(name)")
          .in("id", frameworkIds)
      : { data: [] },
    role === "admin_system"
      ? supabase
          .from("profiles")
          .select("id,display_name")
          .eq("role", "peserta")
          .order("display_name")
      : { data: [] },
    canViewPrivate && reportRows.some((row) => row.snapshot_id)
      ? supabase
          .from("assessment_snapshot_private_sources")
          .select("snapshot_id,private_payload")
          .in(
            "snapshot_id",
            reportRows.flatMap((row) =>
              row.snapshot_id ? [row.snapshot_id] : [],
            ),
          )
      : { data: [] },
    canManage
      ? supabase.rpc("get_event_assessment_progress", {
          target_event_id: selectedEvent.id,
        })
      : { data: [] },
    canManage
      ? supabase
          .from("instructor_event_assignments")
          .select("profiles(display_name)")
          .eq("event_id", selectedEvent.id)
      : { data: [] },
  ]);
  const { data: versions } = versionsRes as { data: unknown };
  const versionList = asRows<RubricVersionJoined>(
    versions,
    (row) => typeof row.id === "string" && "stage" in row,
  );
  // Nama materi per kegiatan terkini per versi rubrik. Dipakai untuk
  // menyelesaikan label beku snapshot lama di lapisan tampilan; isi
  // snapshot_data di basis data tidak diubah.
  const materialNameByVersionId: Record<string, string> = {};
  for (const version of versionList) {
    const name = cleanMaterialLabel(
      firstRelated(version.rubric_materials)?.name,
    );
    if (name) materialNameByVersionId[version.id] = name;
  }
  for (const row of reportRows) {
    row.snapshot_data =
      role === "bidang_kader"
        ? compactReportSummarySnapshot(
            row.snapshot_data,
            materialNameByVersionId,
          )
        : compactReportSnapshot(row.snapshot_data, materialNameByVersionId);
  }
  const indicatorNames: Record<string, string> = {};
  for (const version of versionList)
    for (const aspect of relatedRows(version.rubric_aspects))
      for (const mapping of relatedRows(aspect.rubric_indicator_aspects))
        for (const indicator of relatedRows(mapping.rubric_indicators))
          indicatorNames[indicator.competency_indicator_id ?? indicator.id] =
            indicator.name;
  const frameworkVersionsRaw = (frameworkVersionsRawRes as { data: unknown })
    .data;
  const frameworkVersions = asRows<CompetencyFrameworkVersionJoined>(
    frameworkVersionsRaw,
    (row) => typeof row.id === "string" && typeof row.version === "number",
  );
  const versionInfoBySnapshot = new Map<string, string[]>();
  for (const row of reportRows) {
    if (!row.snapshot_id) continue;
    const labels: string[] = [];
    for (const framework of frameworkVersions)
      if ((row.framework_version_ids ?? []).includes(framework.id)) {
        const item = firstRelated(framework.competency_frameworks);
        labels.push(`${item?.name ?? "Framework"} v${framework.version}`);
      }
    for (const rubricId of row.rubric_version_ids ?? []) {
      const version = versionList.find((item) => item.id === rubricId);
      if (version) {
        const item = firstRelated(version.rubric_materials);
        const stage = stageLabel(version.stage);
        labels.push(
          `${stage} v${version.version}${item?.name ? ` · ${item.name}` : ""}`,
        );
      }
    }
    versionInfoBySnapshot.set(row.snapshot_id, labels);
  }
  const candidateAccounts = (candidateAccountsRes as { data: unknown }).data;
  const privateSources = (privateSourcesRes as { data: unknown }).data;
  const observerProgress = (observerProgressRes as { data: unknown }).data;
  const instructorAssignments = asRows<{
    profiles?:
      | { display_name?: string | null }
      | { display_name?: string | null }[]
      | null;
  }>(
    (instructorAssignmentsRes as { data: unknown }).data,
    (row) => typeof row === "object" && row !== null && "profiles" in row,
  );
  const instructorNames = [
    ...new Set(
      instructorAssignments
        .map((row) => firstRelated(row.profiles)?.display_name)
        .filter((name): name is string => !!name),
    ),
  ]
    .sort()
    .join(", ");
  const readinessNotices = canManage
    ? await getReadinessNotices({
        role,
        surface: "laporan",
        flags: {
          report_not_published: reportRows.some(
            (row) => row.snapshot_id && !row.published_at,
          ),
        },
        params: { eventId: selectedEvent.id },
      })
    : [];
  return (
    <>
      <ReadinessNotices
        notices={readinessNotices}
        scopeKey={`laporan:${selectedEvent.id}`}
      />
      <Phase7ReportWorkspace
        role={role}
        event={selectedEvent}
        events={(events ?? []) as EventRow[]}
        rows={reportRows}
        participantId={participantId ?? null}
        indicatorNames={indicatorNames}
        instructorNames={instructorNames}
        versionInfoBySnapshot={Object.fromEntries(versionInfoBySnapshot)}
        materialNameByVersionId={materialNameByVersionId}
        canManage={canManage}
        canViewPrivate={canViewPrivate}
        canAssignAccounts={role === "admin_system"}
        candidateAccounts={
          (candidateAccounts ?? []) as {
            id: string;
            display_name: string | null;
          }[]
        }
        privateSources={(privateSources ?? []) as PrivateSourceRow[]}
        observerProgress={(observerProgress ?? []) as AssessmentProgressRow[]}
        reportError={reportError?.message ?? null}
        publishAction={publishReport}
        unpublishAction={unpublishReport}
        assignAction={assignParticipantAccount}
      />
    </>
  );
}
