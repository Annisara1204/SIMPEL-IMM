import { sessionLoginUrl } from "@/lib/session-login";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { AppRole } from "@/lib/roles";
import { HomeHero } from "@/components/home-hero";
import { Phase7DashboardHome } from "@/components/phase7-dashboard-home";
import { DashboardContent } from "@/components/simulated-panels";
import { DashboardAssessmentResults } from "@/components/dashboard-assessment-results";
import { createClient } from "@/lib/supabase/server";
import { asRows } from "@/lib/relations";
import { loadDashboardAssessmentData } from "@/lib/dashboard-results";
import {
  isModeratorPosition,
  loadParticipantReportPhase7Home,
  loadPersonalProgressPhase7Home,
  loadStaffPhase7Home,
  type Phase7Home,
} from "@/lib/phase7-home";
import {
  InstructorDutyDashboard,
  type InstructorAssignment,
  type InstructorDuty,
  type InstructorParticipantEvent,
} from "@/components/instructor-duty-dashboard";
import { getDashboardReadinessFlags } from "@/lib/dashboard-readiness";
import { getReadinessNotices } from "@/lib/readiness-server";
import { ReadinessNotices } from "@/components/readiness-notices";

const allowedRoles: AppRole[] = [
  "admin_system",
  "bidang_kader",
  "observer",
  "instruktur",
  "komisariat",
  "peserta",
];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const params = await searchParams;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key)
    return (
      <div className="state-page">
        <h1>Login belum dikonfigurasi</h1>
        <p>Aplikasi belum siap digunakan. Hubungi Admin sistem.</p>
        <Link prefetch={false} href="/login">
          Kembali ke login
        </Link>
      </div>
    );
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect(await sessionLoginUrl());
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name, role, account_type, commissariat_id")
    .eq("id", userId)
    .maybeSingle();
  if (error) redirect("/login?reason=session");
  if (!profile?.role || !allowedRoles.includes(profile.role as AppRole))
    return (
      <div className="state-page">
        <h1>Akun sedang menunggu penetapan akses</h1>
        <p>
          Dashboard belum menampilkan fitur. Superadmin akan menetapkan role
          dan, untuk Instruktur, subrole serta penugasan kegiatan.
        </p>
        <Link prefetch={false} href="/dashboard/profil">
          Lengkapi profil saya
        </Link>
        <form action="/auth/signout" method="post">
          <button>Keluar</button>
        </form>
      </div>
    );
  type InstructorAssignmentRow = {
    id: string;
    event_id: string;
    position: string;
    created_at: string | null;
    events: { name: string } | { name: string }[] | null;
  };
  let instructorAssignmentRows: InstructorAssignmentRow[] = [];
  if (profile.role === "instruktur") {
    const { data: allAssignments } = await supabase
      .from("instructor_event_assignments")
      .select("id, event_id, position, created_at, events(name)")
      .eq("instructor_id", userId)
      .order("created_at");
    instructorAssignmentRows = asRows<InstructorAssignmentRow>(
      allAssignments,
      (row) => typeof row.id === "string" && typeof row.event_id === "string",
    );
    if (!instructorAssignmentRows.length)
      return (
        <div className="state-page">
          <h1>Akun menunggu penugasan Superadmin</h1>
          <p>
            Role Instruktur sudah ditetapkan, tetapi dashboard baru terbuka
            setelah Superadmin menetapkan subrole dan kegiatan.
          </p>
          <Link prefetch={false} href="/dashboard/profil">
            Buka Profil saya
          </Link>
          <form action="/auth/signout" method="post">
            <button>Keluar</button>
          </form>
        </div>
      );
  }
  let phase7Home: Phase7Home | null = null;
  if (["admin_system", "bidang_kader"].includes(profile.role)) {
    phase7Home = await loadStaffPhase7Home(supabase, {
      includeAdminSummary: profile.role === "admin_system",
      includeSubmissionCount: profile.role === "admin_system",
    });
  } else if (profile.role === "instruktur") {
    const moderator = instructorAssignmentRows.some((item) =>
      isModeratorPosition(item.position),
    );
    phase7Home = moderator
      ? await loadStaffPhase7Home(supabase, {
          includeSubmissionCount: true,
        })
      : await loadPersonalProgressPhase7Home(supabase, userId, "instructor");
  } else if (profile.role === "observer") {
    phase7Home = await loadPersonalProgressPhase7Home(
      supabase,
      userId,
      "observer",
    );
  } else if (profile.role === "peserta") {
    phase7Home = await loadParticipantReportPhase7Home(supabase);
  }
  const isModeratorInstructor =
    profile.role === "instruktur" &&
    instructorAssignmentRows.some((item) => isModeratorPosition(item.position));

  // Dashboard Komisariat dari data nyata: kegiatan yang punya peserta
  // komisariat akun ini + rekap agregat RPC yang sudah ada (tanpa identitas).
  type CommissariatBucket = {
    key: string;
    count: number;
    average_score: number | null;
  };
  type CommissariatEventRow = {
    id: string;
    name: string;
    location: string | null;
    startsOn: string | null;
    endsOn: string | null;
    status: string | null;
    totalParticipants: number | null;
    averageScore: number | null;
    distribution: CommissariatBucket[] | null;
    summaryUnavailable: boolean;
  };
  let commissariatName: string | null = null;
  let commissariatEvents: CommissariatEventRow[] = [];
  if (profile.role === "komisariat" && profile.commissariat_id) {
    const { data: commissariat } = await supabase
      .from("commissariats")
      .select("name")
      .eq("id", profile.commissariat_id)
      .maybeSingle();
    commissariatName = commissariat?.name ?? null;
    const { data: participantRows } = await supabase
      .from("participants")
      .select("event_id")
      .eq("commissariat_id", profile.commissariat_id);
    // RLS peserta tidak memberi baca ke peran Komisariat, jadi sumber
    // penemuan kegiatan hanya daftar peserta tidak cukup. Pengajuan milik
    // komisariat sendiri (commissariat_submissions) memang boleh dibaca
    // perannya (dipakai halaman Pengajuan) — gabungkan kedua sumber event_id.
    const { data: submissionRows } = await supabase
      .from("commissariat_submissions")
      .select("event_id")
      .eq("commissariat_id", profile.commissariat_id);
    const eventIds = [
      ...new Set([
        ...((participantRows ?? []) as { event_id?: string | null }[])
          .map((row) => row.event_id)
          .filter((id): id is string => typeof id === "string"),
        ...((submissionRows ?? []) as { event_id?: string | null }[])
          .map((row) => row.event_id)
          .filter((id): id is string => typeof id === "string"),
      ]),
    ];
    if (eventIds.length) {
      const { data: eventRows } = await supabase
        .from("events")
        .select("id,name,location,starts_on,ends_on,status")
        .in("id", eventIds)
        .is("archived_at", null)
        .order("starts_on", { ascending: false });
      commissariatEvents = await Promise.all(
        (
          (eventRows ?? []) as {
            id: string;
            name: string;
            location: string | null;
            starts_on: string | null;
            ends_on: string | null;
            status: string | null;
          }[]
        ).map(async (event) => {
          const { data: summary, error: summaryError } = await supabase.rpc(
            "get_commissariat_event_summary",
            { target_event_id: event.id },
          );
          const row = (summary?.[0] ?? null) as {
            total_participants?: number | null;
            average_score?: number | null;
            distribution?: CommissariatBucket[] | string | null;
          } | null;
          let distribution: CommissariatBucket[] | null = null;
          if (Array.isArray(row?.distribution)) {
            distribution = row.distribution;
          } else if (typeof row?.distribution === "string") {
            try {
              const parsed = JSON.parse(row.distribution);
              distribution = Array.isArray(parsed) ? parsed : null;
            } catch {
              distribution = null;
            }
          }
          return {
            id: event.id,
            name: event.name,
            location: event.location,
            startsOn: event.starts_on,
            endsOn: event.ends_on,
            status: event.status,
            totalParticipants: row?.total_participants ?? null,
            averageScore:
              typeof row?.average_score === "number"
                ? row.average_score
                : row?.average_score != null
                  ? Number(row.average_score)
                  : null,
            distribution,
            summaryUnavailable: !!summaryError,
          };
        }),
      );
    }
  }
  const assessmentData =
    phase7Home && !isModeratorInstructor
      ? null
      : await loadDashboardAssessmentData(supabase, profile.role);
  let instructorAssignments: InstructorAssignment[] = [];
  let instructorParticipantEvents: InstructorParticipantEvent[] = [];
  if (profile.role === "instruktur") {
    const assignmentRows = instructorAssignmentRows;
    const ids = assignmentRows.map((assignment) => assignment.id);
    const { data: dutyRows } = ids.length
      ? await supabase
          .from("instructor_duty_items")
          .select("id, title, is_done, instructor_assignment_id")
          .in("instructor_assignment_id", ids)
          .order("created_at")
      : { data: [] };
    instructorAssignments = (assignmentRows ?? []).map((assignment) => {
      const eventRelation = assignment.events;
      const event = Array.isArray(eventRelation)
        ? eventRelation[0]
        : eventRelation;
      return {
        id: assignment.id,
        event_id: assignment.event_id,
        position: assignment.position,
        event_name: event?.name ?? "Kegiatan DAD",
        duties: ((dutyRows ?? []) as InstructorDuty[]).filter(
          (duty) => duty.instructor_assignment_id === assignment.id,
        ),
      };
    });
    const eventIds = [
      ...new Set(
        (assignmentRows ?? []).map((assignment) => assignment.event_id),
      ),
    ];
    if (eventIds.length) {
      const { data: events } = await supabase
        .from("events")
        .select(
          "id, name, participants(id, display_name, commissariat, major, entry_year, position)",
        )
        .is("archived_at", null)
        .in("id", eventIds)
        .order("starts_on", { ascending: false });
      instructorParticipantEvents = (events ?? []).map((event) => ({
        ...event,
        participants: event.participants ?? [],
      }));
    }
  }
  const role = profile.role as AppRole;
  const readinessFlags = await getDashboardReadinessFlags(
    supabase,
    role,
    userId,
  );
  const readinessNotices = await getReadinessNotices({
    role,
    surface: "dashboard",
    flags: readinessFlags,
  });
  return (
    <>
      <HomeHero role={role} />
      <ReadinessNotices notices={readinessNotices} scopeKey="dashboard" />
      {params.reason === "akses" && (
        <p className="notice" role="status">
          Rekap penilaian tidak tersedia untuk subrole ini. Anda tetap dapat
          mengisi Observasi untuk kegiatan yang ditugaskan.
        </p>
      )}
      {role === "instruktur" && (
        <InstructorDutyDashboard
          assignments={instructorAssignments}
          participantEvents={instructorParticipantEvents}
        />
      )}
      {role === "instruktur" && isModeratorInstructor && assessmentData && (
        <DashboardAssessmentResults data={assessmentData} />
      )}
      {phase7Home ? (
        <Phase7DashboardHome data={phase7Home} />
      ) : role === "komisariat" ? (
        <section className="event-manage-card">
          <div className="panel-heading">
            <div>
              <h2>Kegiatan komisariat Anda</h2>
              <p>
                {commissariatName
                  ? `Rekap agregat untuk ${commissariatName}.`
                  : "Akun ini belum tertaut ke komisariat. Hubungi Admin Sistem."}
              </p>
            </div>
          </div>
          {commissariatEvents.length ? (
            commissariatEvents.map((event) => (
              <article
                className="assignment-row monitoring-event-row"
                key={event.id}
              >
                <div className="monitoring-event-info">
                  <strong>{event.name}</strong>
                  <div className="monitoring-pills">
                    <span className="badge badge--neutral">
                      {event.startsOn ?? "tanggal belum tercatat"}
                      {event.endsOn ? ` — ${event.endsOn}` : ""}
                    </span>
                    {event.location && (
                      <span className="badge badge--neutral">
                        {event.location}
                      </span>
                    )}
                  </div>
                  {event.summaryUnavailable ? (
                    <small>
                      Rekap agregat belum tersedia untuk kegiatan ini.
                    </small>
                  ) : (
                    <small>
                      Peserta terbit: {event.totalParticipants ?? 0}
                      {" · "}
                      Rata-rata:{" "}
                      {event.averageScore === null
                        ? "belum tersedia"
                        : event.averageScore.toFixed(1)}
                    </small>
                  )}
                  {event.distribution && event.distribution.length > 0 && (
                    <small>
                      Distribusi:{" "}
                      {event.distribution
                        .map(
                          (bucket) =>
                            `${bucket.key} ${bucket.count} peserta (rata-rata ${bucket.average_score?.toFixed(1) ?? "—"})`,
                        )
                        .join(" · ")}
                    </small>
                  )}
                </div>
              </article>
            ))
          ) : (
            <p>Belum ada kegiatan yang terhubung dengan komisariat Anda.</p>
          )}
          <div className="privacy-note">
            Nilai individu dan catatan observasi pribadi tidak ditampilkan di
            sini. Rekap hanya memuat agregat peserta yang rapornya sudah
            diterbitkan.
          </div>
        </section>
      ) : (
        <>
          <DashboardContent
            role={role}
            instructorAssignments={instructorAssignments}
          />
          {assessmentData && (
            <DashboardAssessmentResults data={assessmentData} />
          )}
        </>
      )}
      <footer className="page-footer">
        <span>
          IMM Observer <b>·</b> Tahap uji coba
        </span>
        {!phase7Home && role !== "komisariat" && (
          <span>Seluruh data pada fase ini bersifat simulasi</span>
        )}
      </footer>
    </>
  );
}
