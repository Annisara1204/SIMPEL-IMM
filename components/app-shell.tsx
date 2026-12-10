"use client";

/**
 * App shell bersama: sidebar navigasi + topbar (breadcrumb dari URL, sesi,
 * Keluar). Dipakai oleh seluruh halaman /dashboard/* (via layout) dan portal
 * publik (/). Semua item menu adalah tautan nyata — tidak ada tombol mati.
 */
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

function subscribeCollapsed(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("imm-sidebar-collapsed", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("imm-sidebar-collapsed", onStoreChange);
  };
}

function getCollapsedSnapshot(): boolean {
  try {
    return window.localStorage.getItem("imm-sidebar-collapsed") === "1";
  } catch {
    return false;
  }
}

function getCollapsedServerSnapshot(): boolean {
  return false;
}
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
  PanelLeftClose,
  PanelLeftOpen,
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
import { isModeratorPosition } from "@/lib/phase7-home";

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
  instructorPositions,
  children,
}: {
  role: AppRole | null;
  displayName?: string;
  isPublic?: boolean;
  instructorPositions?: string[];
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  // Keadaan ciut desktop dibaca dari localStorage lewat store eksternal:
  // cocok untuk hidrasi (server selalu false) dan berubah antar-tab.
  const collapsed = useSyncExternalStore(
    subscribeCollapsed,
    getCollapsedSnapshot,
    getCollapsedServerSnapshot,
  );

  const toggleCollapsed = () => {
    try {
      window.localStorage.setItem(
        "imm-sidebar-collapsed",
        collapsed ? "0" : "1",
      );
    } catch {
      // abaikan bila penyimpanan tidak tersedia
    }
    window.dispatchEvent(new Event("imm-sidebar-collapsed"));
  };
  const sidebarRef = useRef<HTMLElement | null>(null);
  const burgerRef = useRef<HTMLButtonElement | null>(null);
  const drawerCloseRef = useRef<HTMLButtonElement | null>(null);

  // Drawer mobile: fokus pindah ke tombol tutup saat dibuka, Escape menutup
  // dan mengembalikan fokus ke burger. Tanpa ini Tab dari burger justru
  // masuk ke konten di belakang scrim (urutan DOM sidebar sebelum topbar).
  useLayoutEffect(() => {
    if (!mobileOpen) return;
    // Drawer punya transisi visibility 0,22s (responsive.css): fokus selama
    // transisi gagal karena elemen masih hidden di awal animasi. Tunda
    // pemindahan fokus sesudah transisi selesai.
    const focusTimer = window.setTimeout(() => {
      drawerCloseRef.current?.focus();
    }, 240);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        burgerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const closeMobileDrawer = () => {
    setMobileOpen(false);
    burgerRef.current?.focus();
  };

  // Jebakan Tab di dalam drawer yang sedang terbuka: Tab berputar di antara
  // kontrol sidebar, tidak bocor ke konten di belakang scrim.
  const trapDrawerTab = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (!mobileOpen || event.key !== "Tab") return;
    const root = sidebarRef.current;
    if (!root) return;
    const focusables = Array.from(
      root.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const pathname = usePathname();
  const rawItems =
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
  // Instruktur yang semua penugasannya non-moderator (IoT/Vice IoT) tidak
  // dijanjikan menu Evaluasi/Laporan: halamannya memantulkan mereka ke
  // dashboard. Observasi dan Peringkat Peserta tetap tampil.
  const items =
    role === "instruktur" &&
    instructorPositions &&
    instructorPositions.length > 0 &&
    !instructorPositions.some(isModeratorPosition)
      ? rawItems.filter(
          (item) =>
            item.label !== "Evaluasi Kolektif" &&
            item.label !== "Laporan & Rapor",
        )
      : rawItems;
  const groups = [...new Set(items.map((item) => item.group))];

  return (
    <div className={`app-shell ${collapsed ? "app-shell--collapsed" : ""}`}>
      <a className="skip-link" href="#main-content">
        Lewati ke konten
      </a>
      <aside
        ref={sidebarRef}
        onKeyDown={trapDrawerTab}
        className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}
      >
        <div className="brand">
          <div className="brand-mark">
            i<span>•</span>
          </div>
          <div>
            <strong>IMM Observer</strong>
            <small>KOTA BANDUNG</small>
          </div>
          <button
            type="button"
            className="sidebar-toggle"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Buka bilah sisi" : "Ciutkan bilah sisi"}
            title={collapsed ? "Buka bilah sisi" : "Ciutkan bilah sisi"}
          >
            {collapsed ? (
              <PanelLeftOpen size={19} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={19} aria-hidden="true" />
            )}
          </button>
          <button
            ref={drawerCloseRef}
            className="mobile-close"
            onClick={closeMobileDrawer}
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
        <nav id="imm-primary-nav" aria-label="Navigasi utama">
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
          onClick={closeMobileDrawer}
          aria-label="Tutup navigasi"
        />
      )}
      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              ref={burgerRef}
              className="mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
              aria-expanded={mobileOpen}
              aria-controls="imm-primary-nav"
            >
              <Menu size={19} aria-hidden="true" />
            </button>
            <div className="breadcrumb">
              {pathname === "/dashboard" && !isPublic ? (
                <b>Dashboard</b>
              ) : (
                <>
                  {isPublic ? "Publik" : "Dashboard"}{" "}
                  <span aria-hidden="true">/</span>{" "}
                  <b>{breadcrumbLabel(pathname)}</b>
                </>
              )}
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
                <button className="btn btn--outline btn--lg" type="submit">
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
