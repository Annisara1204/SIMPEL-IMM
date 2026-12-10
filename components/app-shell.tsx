"use client";

/**
 * App shell bersama: sidebar navigasi + topbar (breadcrumb dari URL, sesi,
 * Keluar). Dipakai oleh seluruh halaman /dashboard/* (via layout) dan portal
 * publik (/). Semua item menu adalah tautan nyata — tidak ada tombol mati.
 */
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardList,
  Eye,
  FileText,
  LayoutDashboard,
  Menu,
  MessagesSquare,
  SlidersHorizontal,
  Upload,
  UserRound,
  X,
  GraduationCap,
  ClipboardCheck,
  ScanText,
  Trophy,
  BellRing,
  type LucideIcon,
} from "lucide-react";
import {
  navHref,
  breadcrumbLabel,
  roleLabels,
  isActiveNav,
} from "@/lib/navigation";
import type { AppRole } from "@/lib/roles";

type NavItem = { label: string; icon: LucideIcon; group: string };
const PROFESSIONAL_MENU: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, group: "MENU UTAMA" },
];
const menuByRole: Record<AppRole, NavItem[]> = {
  public: [{ label: "Dashboard", icon: LayoutDashboard, group: "MENU UTAMA" }],
  admin_system: [
    ...PROFESSIONAL_MENU,
    { label: "Kegiatan DAD", icon: CalendarDays, group: "KEGIATAN" },
    { label: "Peserta", icon: UserRound, group: "KEGIATAN" },
    { label: "Seleksi Komisariat", icon: ClipboardCheck, group: "KEGIATAN" },
    { label: "Kerangka DAD", icon: FileText, group: "PENILAIAN" },
    {
      label: "Pengaturan Penilaian",
      icon: SlidersHorizontal,
      group: "PENILAIAN",
    },
    { label: "Observasi", icon: Eye, group: "PENILAIAN" },
    {
      label: "Evaluasi Kolektif",
      icon: MessagesSquare,
      group: "PENILAIAN",
    },
    {
      label: "Analitik & Rekap",
      icon: BarChart3,
      group: "LAPORAN",
    },
    { label: "Analisis Bukti", icon: ScanText, group: "LAPORAN" },
    {
      label: "Peringkat Peserta",
      icon: Trophy,
      group: "LAPORAN",
    },
    {
      label: "Laporan & Rapor",
      icon: ClipboardList,
      group: "LAPORAN",
    },
    { label: "Impor Hasil Tes", icon: Upload, group: "LAPORAN" },
    { label: "Pengguna", icon: GraduationCap, group: "PENGATURAN & MASTER" },
    { label: "Komisariat", icon: Building2, group: "PENGATURAN & MASTER" },
    {
      label: "Pengaturan Pengingat",
      icon: BellRing,
      group: "PENGATURAN & MASTER",
    },
  ],
  bidang_kader: [
    ...PROFESSIONAL_MENU,
    { label: "Kerangka DAD", icon: FileText, group: "PENILAIAN" },
    {
      label: "Pengaturan Penilaian",
      icon: SlidersHorizontal,
      group: "PENILAIAN",
    },
    {
      label: "Evaluasi Kolektif",
      icon: MessagesSquare,
      group: "PENILAIAN",
    },
    { label: "Analitik & Rekap", icon: BarChart3, group: "LAPORAN" },
    { label: "Laporan & Rapor", icon: ClipboardList, group: "LAPORAN" },
  ],
  observer: [
    ...PROFESSIONAL_MENU,
    { label: "Kegiatan DAD", icon: CalendarDays, group: "KEGIATAN" },
    { label: "Peserta", icon: UserRound, group: "KEGIATAN" },
    { label: "Seleksi Komisariat", icon: ClipboardCheck, group: "KEGIATAN" },
    { label: "Kerangka DAD", icon: FileText, group: "PENILAIAN" },
    { label: "Observasi", icon: Eye, group: "PENILAIAN" },
    { label: "Peringkat Peserta", icon: Trophy, group: "LAPORAN" },
  ],
  instruktur: [
    ...PROFESSIONAL_MENU,
    { label: "Profil Peserta", icon: UserRound, group: "KEGIATAN" },
    { label: "Kerangka DAD", icon: FileText, group: "PENILAIAN" },
    { label: "Observasi", icon: Eye, group: "PENILAIAN" },
    { label: "Evaluasi Kolektif", icon: MessagesSquare, group: "PENILAIAN" },
    { label: "Peringkat Peserta", icon: Trophy, group: "LAPORAN" },
    { label: "Laporan & Rapor", icon: ClipboardList, group: "LAPORAN" },
  ],
  komisariat: [
    ...PROFESSIONAL_MENU,
    { label: "Pengajuan Peserta", icon: Upload, group: "KEGIATAN" },
  ],
  peserta: [
    ...PROFESSIONAL_MENU,
    {
      label: "Laporan & Rapor",
      icon: ClipboardList,
      group: "LAPORAN",
    },
  ],
};

export function AppShell({
  role,
  displayName,
  isPublic = false,
  children,
}: {
  role: AppRole | null;
  displayName?: string;
  isPublic?: boolean;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const items =
    role === null
      ? []
      : role === "public"
        ? menuByRole[role]
        : [
            ...menuByRole[role],
            {
              label: "Profil Instruktur",
              icon: GraduationCap,
              group: "INFORMASI",
            },
            { label: "Profil saya", icon: UserRound, group: "AKUN" },
          ];
  const groups = [...new Set(items.map((item) => item.group))];

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Lewati ke konten
      </a>
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            i<span>•</span>
          </div>
          <div>
            <strong>IMM Observer</strong>
            <small>KOTA BANDUNG</small>
          </div>
          <button
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu"
          >
            <X size={23} aria-hidden="true" />
          </button>
        </div>
        <div className="event-switch">
          <span className="event-dot" />
          <div>
            <small>{isPublic ? "PORTAL INFORMASI" : "KEGIATAN AKTIF"}</small>
            <strong>{isPublic ? "Informasi DAD" : "Kegiatan DAD"}</strong>
          </div>
        </div>
        <nav aria-label="Navigasi utama">
          {groups.map((group) => {
            const groupItems = items.filter((item) => item.group === group);
            const hasActiveItem = groupItems.some((item) => {
              const href = navHref(item.label, role ?? "public");
              return href ? isActiveNav(pathname, href) : false;
            });
            const renderLinks = () =>
              groupItems.map((item) => {
                const href = navHref(item.label, role ?? "public");
                if (!href) return null;
                const isCurrent = isActiveNav(pathname, href);
                return (
                  <Link
                    prefetch={false}
                    key={item.label}
                    className={`nav-link ${isCurrent ? "active" : ""}`}
                    href={href}
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                  >
                    <item.icon
                      className="nav-icon"
                      aria-hidden="true"
                      size={16}
                      strokeWidth={1.8}
                    />
                    {item.label}
                  </Link>
                );
              });

            if (group === "PENGATURAN & MASTER") {
              return (
                <details
                  className="nav-group nav-group-details"
                  key={group}
                  open={hasActiveItem}
                >
                  <summary>{group}</summary>
                  {renderLinks()}
                </details>
              );
            }

            return (
              <div className="nav-group" key={group}>
                <p>{group}</p>
                {renderLinks()}
              </div>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div>
            <strong>Butuh bantuan?</strong>
            <small>Hubungi Admin atau panitia kegiatan</small>
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="scrim"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup navigasi"
        />
      )}
      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
            >
              <Menu size={19} aria-hidden="true" />
            </button>
            <div className="breadcrumb">
              {isPublic ? "Publik" : "Dashboard"}{" "}
              <span aria-hidden="true">/</span>{" "}
              <b>{breadcrumbLabel(pathname)}</b>
            </div>
          </div>
          <div className="topbar-right">
            {!isPublic && role !== null && (
              <div className="profile">
                <div className="avatar">
                  {displayName?.slice(0, 2).toUpperCase() ?? "AK"}
                </div>
                <div className="profile-text">
                  <strong>{displayName ?? "Akun pengguna"}</strong>
                  <small>{role ? roleLabels[role] : "Akun pengguna"}</small>
                </div>
              </div>
            )}
            {!isPublic && role !== null && (
              <form action="/auth/signout" method="post">
                <button className="signout-button" type="submit">
                  Keluar
                </button>
              </form>
            )}
          </div>
        </header>
        <main id="main-content" className="content" tabIndex={-1}>
          {children}
        </main>
      </section>
    </div>
  );
}
