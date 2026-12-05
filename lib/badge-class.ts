/** Pemetaan status ke kelas badge, dipakai nilai status dinamis. */
export function statusBadgeClass(
  status: string,
  domain: "report" | "submission" = "report",
): string {
  const value = status.toLowerCase();
  if (value === "published" || value === "diterbitkan")
    return "badge badge--published";
  if (
    value === "finalized" ||
    value === "final" ||
    value === "pengajuan selesai"
  ) {
    if (domain === "submission" && value !== "final")
      return "badge badge--success";
    return "badge badge--finalized";
  }
  if (value === "provisional" || value === "sementara")
    return "badge badge--provisional";
  if (
    value === "done" ||
    value === "selesai" ||
    value === "approved" ||
    value === "disetujui"
  )
    return "badge badge--success";
  if (value === "rejected" || value === "ditolak")
    return "badge badge--warning";
  if (value === "live" || value === "ongoing" || value === "berlangsung")
    return "badge badge--neutral";
  return "badge badge--neutral";
}
