import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { ActionErrorBanner } from "@/components/action-error-banner";
import { roleLabels } from "@/lib/navigation";
import type { AppRole } from "@/lib/roles";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return <>{children}</>;

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return <>{children}</>; // halaman menentukan sendiri (redirect login)

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", userId)
    .maybeSingle();

  // Posisi penugasan Instruktur diteruskan ke shell agar menu Evaluasi/
  // Laporan tidak dijanjikan ke subrole non-moderator (IoT/Vice IoT)
  // yang halamannya memang memantulkan mereka ke dashboard.
  let instructorPositions: string[] | undefined;
  if (profile?.role === "instruktur") {
    const { data: assignmentRows } = await supabase
      .from("instructor_event_assignments")
      .select("position")
      .eq("instructor_id", userId);
    instructorPositions = (assignmentRows ?? [])
      .map((row: { position?: string | null }) => row.position)
      .filter((value): value is string => typeof value === "string");
  }

  const rawRole = profile?.role as AppRole | undefined;
  // Akun tanpa role tetap boleh masuk ke halaman (profil bisa diisi);
  // /dashboard menampilkan arahan "menunggu penetapan akses" untuk mereka.
  // Halaman lain menggerbang role masing-masing dan mengalihkan ke
  // /dashboard bila tidak berwenang.
  const shellRole =
    rawRole && rawRole in roleLabels ? (rawRole as AppRole) : null;

  return (
    <AppShell
      role={shellRole}
      displayName={profile?.display_name ?? undefined}
      instructorPositions={instructorPositions}
    >
      <Suspense fallback={null}>
        <ActionErrorBanner />
      </Suspense>
      {children}
    </AppShell>
  );
}
