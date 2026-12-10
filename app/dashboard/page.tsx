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
    .select("display_name, role, account_type")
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
        {!phase7Home && (
          <span>Seluruh data pada fase ini bersifat simulasi</span>
        )}
      </footer>
    </>
  );
}
