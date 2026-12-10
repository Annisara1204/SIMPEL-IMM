/**
 * Pemuatan ringkasan awal untuk dashboard berbasis data (Phase 6/7).
 * Dipakai oleh `app/dashboard/page.tsx` dan dibagikan sebagai tipe dengan
 * `components/role-dashboard.tsx`.
 */

import type { createClient } from "./supabase/server";
import { asRows, firstRelated, type Relation } from "./relations";
import { stageLabel } from "./stage-labels";
import type { ParticipantReport, StaffEventSummaryRow } from "./supabase-rows";
import { roleLabels } from "./navigation";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type StaffEventSummary = {
  id: string;
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  status: string | null;
  participants: number;
  finalized: number;
  published: number;
  provisional: number;
  passed: number;
  notPassed: number;
  furtherDiscussion: number;
  averageScore: number | null;
  reviewers: number;
  sessions: number;
  assessmentSubmissions: number;
  submissionsHidden?: boolean;
  latestActivity: string | null;
  unavailable: boolean;
};

export type AdminSummary = {
  usersByRole: { role: string; label: string; count: number }[];
  configStatus: { label: string; value: number }[];
};

export type AssignedEventSummary = {
  id: string;
  name: string;
  location: string | null;
  startsOn: string | null;
  endsOn: string | null;
  status: string | null;
};

export type Phase7Home =
  | {
      kind: "staff";
      events: StaffEventSummary[];
      adminSummary?: AdminSummary;
    }
  | {
      kind: "personal";
      total: number;
      draft: number;
      submitted: number;
      finalized: number;
      assessedParticipants: number;
      assignedEvents?: AssignedEventSummary[];
      sessions: {
        eventName: string;
        sessionName: string;
        status: string;
        updatedAt: string | null;
      }[];
      unavailable: boolean;
    }
  | { kind: "participant"; report: ParticipantReport | null };

/** Subrole Instruktur yang berhak melihat ringkasan seluruh kegiatan. */
export const MODERATOR_POSITIONS = [
  "mot",
  "vice_mot",
  "master_observer",
  "vice_observer",
] as const;

export function isModeratorPosition(position: string): boolean {
  return (MODERATOR_POSITIONS as readonly string[]).includes(position);
}

type SubmissionJoinRow = {
  id: string;
  status: string;
  participant_id: string;
  updated_at: string | null;
  rubric_versions: Relation<{
    stage: string;
    material_id: string | null;
    events: Relation<{ name: string }>;
    rubric_materials: Relation<{ name: string }>;
  }>;
};

async function summarizeEvent(
  supabase: Supabase,
  event: {
    id: string;
    name: string;
    starts_on?: string | null;
    ends_on?: string | null;
    status?: string | null;
  },
  options: { includeSubmissionCount: boolean } = {
    includeSubmissionCount: true,
  },
): Promise<StaffEventSummary> {
  const { data: versions } = await supabase
    .from("rubric_versions")
    .select("id")
    .eq("event_id", event.id)
    .eq("status", "active");
  const versionIds = (versions ?? []).map((item: { id: string }) => item.id);
  const [
    { data: summary, error },
    { data: progress, error: progressError },
    { data: submissions, error: submissionsError },
  ] = await Promise.all([
    supabase.rpc("get_staff_event_summary", { target_event_id: event.id }),
    supabase.rpc("get_event_assessment_progress", {
      target_event_id: event.id,
    }),
    versionIds.length && options.includeSubmissionCount
      ? supabase
          .from("assessment_submissions")
          .select("id,status,updated_at")
          .in("rubric_version_id", versionIds)
          .order("updated_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);
  const row = (summary?.[0] ?? null) as StaffEventSummaryRow | null;
  return {
    id: event.id,
    name: event.name,
    startsOn: event.starts_on ?? null,
    endsOn: event.ends_on ?? null,
    status: event.status ?? null,
    participants: row?.participants ?? 0,
    finalized: row?.finalized ?? 0,
    published: row?.published ?? 0,
    provisional: row?.provisional ?? 0,
    passed: row?.passed ?? 0,
    notPassed: row?.not_passed ?? 0,
    furtherDiscussion: row?.further_discussion ?? 0,
    averageScore: row?.average_score ?? null,
    reviewers:
      (progress?.[0] as { evaluator_count?: number } | undefined)
        ?.evaluator_count ?? 0,
    sessions: versions?.length ?? 0,
    assessmentSubmissions: submissions?.length ?? 0,
    submissionsHidden: !options.includeSubmissionCount,
    latestActivity: submissions?.[0]?.updated_at ?? null,
    unavailable: !!(error || progressError || submissionsError),
  };
}

/** Ringkasan seluruh kegiatan yang dapat diakses akun ini (staf/koordinator). */
export async function loadStaffPhase7Home(
  supabase: Supabase,
  options: {
    includeSubmissionCount?: boolean;
    includeAdminSummary?: boolean;
  } = {},
): Promise<Phase7Home> {
  const includeSubmissionCount = options.includeSubmissionCount ?? true;
  const { data: events } = await supabase
    .from("events")
    .select("id,name,starts_on,ends_on,status")
    .is("archived_at", null)
    .order("starts_on", { ascending: false });
  const summaries = await Promise.all(
    (events ?? []).map(
      (event: {
        id: string;
        name: string;
        starts_on?: string | null;
        ends_on?: string | null;
        status?: string | null;
      }) => summarizeEvent(supabase, event, { includeSubmissionCount }),
    ),
  );
  if (!options.includeAdminSummary) {
    return { kind: "staff", events: summaries };
  }
  const [
    { data: profileRows },
    { count: activeRubrics },
    { count: activeRules },
    { count: commissariats },
  ] = await Promise.all([
    supabase.from("profiles").select("role"),
    supabase
      .from("rubric_versions")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("readiness_notice_rules")
      .select("id", { count: "exact", head: true })
      .eq("enabled", true),
    supabase.from("commissariats").select("id", { count: "exact", head: true }),
  ]);
  const counts = new Map<string, number>();
  for (const row of (profileRows ?? []) as { role?: string | null }[]) {
    const role = row.role ?? "tanpa_role";
    counts.set(role, (counts.get(role) ?? 0) + 1);
  }
  const usersByRole = Object.entries(roleLabels).map(([role, label]) => ({
    role,
    label,
    count: counts.get(role) ?? 0,
  }));
  const unroled = counts.get("tanpa_role") ?? 0;
  if (unroled > 0) {
    usersByRole.push({
      role: "tanpa_role",
      label: "Belum ada role",
      count: unroled,
    });
  }
  return {
    kind: "staff",
    events: summaries,
    adminSummary: {
      usersByRole,
      configStatus: [
        { label: "Versi rubrik aktif", value: activeRubrics ?? 0 },
        { label: "Aturan pengingat aktif", value: activeRules ?? 0 },
        { label: "Komisariat terdaftar", value: commissariats ?? 0 },
      ],
    },
  };
}

/** Progres kiriman asesmen milik akun sendiri (Observer/Instruktur non-koordinator). */
export async function loadPersonalProgressPhase7Home(
  supabase: Supabase,
  userId: string,
  assignmentKind: "observer" | "instructor" = "observer",
): Promise<Phase7Home> {
  const { data: submissions, error: submissionError } = await supabase
    .from("assessment_submissions")
    .select(
      "id,status,participant_id,updated_at,rubric_versions(stage,material_id,events(name),rubric_materials(name))",
    )
    .eq("observer_id", userId)
    .order("updated_at", { ascending: false });
  const items = asRows<SubmissionJoinRow>(
    submissions,
    (row) =>
      typeof row.id === "string" &&
      typeof row.participant_id === "string" &&
      "status" in row,
  );
  const sessions = items.map((item) => {
    const version = firstRelated(item.rubric_versions);
    const event = firstRelated(version?.events);
    const material = firstRelated(version?.rubric_materials);
    const stage = stageLabel(version?.stage ?? "") || "Sesi asesmen";
    return {
      eventName: event?.name ?? "Kegiatan DAD",
      sessionName: material?.name ? `${stage} · ${material.name}` : stage,
      status: item.status,
      updatedAt: item.updated_at,
    };
  });
  // Kegiatan yang ditugaskan ke akun ini (dashboard utama Observer/Instruktur
  // personal): penugasan nyata, bukan panel simulasi.
  const assignmentQuery =
    assignmentKind === "instructor"
      ? supabase
          .from("instructor_event_assignments")
          .select("event_id")
          .eq("instructor_id", userId)
      : supabase
          .from("observer_assignments")
          .select("event_id")
          .eq("observer_id", userId);
  const { data: assignmentRows } = await assignmentQuery;
  const assignedEventIds = [
    ...new Set(
      ((assignmentRows ?? []) as { event_id?: string | null }[])
        .map((row) => row.event_id)
        .filter((id): id is string => typeof id === "string"),
    ),
  ];
  const { data: assignedEventRows } = assignedEventIds.length
    ? await supabase
        .from("events")
        .select("id,name,location,starts_on,ends_on,status")
        .in("id", assignedEventIds)
        .is("archived_at", null)
        .order("starts_on", { ascending: false })
    : { data: [] as never[] };
  const assignedEvents: AssignedEventSummary[] = (
    assignedEventRows as {
      id: string;
      name: string;
      location: string | null;
      starts_on: string | null;
      ends_on: string | null;
      status: string | null;
    }[]
  ).map((event) => ({
    id: event.id,
    name: event.name,
    location: event.location,
    startsOn: event.starts_on,
    endsOn: event.ends_on,
    status: event.status,
  }));
  return {
    kind: "personal",
    assignedEvents,
    total: items.length,
    draft: items.filter((item) => item.status === "draft").length,
    submitted: items.filter((item) => item.status === "submitted").length,
    finalized: items.filter((item) => item.status === "finalized").length,
    assessedParticipants: new Set(items.map((item) => item.participant_id))
      .size,
    sessions,
    unavailable: !!submissionError,
  };
}

/** Rapor Published milik akun Peserta yang sedang masuk. */
export async function loadParticipantReportPhase7Home(
  supabase: Supabase,
): Promise<Phase7Home> {
  const { data: report } = await supabase.rpc(
    "get_my_published_assessment_report",
  );
  return {
    kind: "participant",
    report:
      report && typeof report === "object"
        ? (report as ParticipantReport)
        : null,
  };
}
