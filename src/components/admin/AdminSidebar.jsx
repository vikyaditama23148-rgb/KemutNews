"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Newspaper,
  Users,
  Video,
  Image as ImageIcon,
  CalendarDays,
  MessageCircle,
  Tag,
  ExternalLink,
  LayoutTemplate,
  GitPullRequest,
  FolderOpen,
  BarChart3,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Layers,
  Network,
  UserCheck,
  ArrowRightLeft,
  Shield,
  Megaphone,
  BookOpenCheck,
} from "lucide-react";
import LogoutButton from "./LogoutButton";
import ThemeToggle from "../ThemeToggle";

const SIDEBAR_STORAGE_KEY = "kemutnews_admin_sidebar_collapsed";

const NAV = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Artikel", href: "/admin/artikel", icon: Newspaper },
  { label: "KEMUT PRESS", href: "/admin/kemut-press", icon: BookOpenCheck },
  { label: "Alur Editorial", href: "/admin/editorial", icon: GitPullRequest },
  { label: "Template Artikel", href: "/admin/template", icon: LayoutTemplate },
  { label: "Klaster Topik", href: "/admin/topik", icon: Layers },
  { label: "Entitas Graph", href: "/admin/entitas", icon: Network },
  { label: "Penulis", href: "/admin/penulis", icon: UserCheck },
  { label: "Media Library", href: "/admin/media", icon: FolderOpen },
  { label: "Analitik & GSC", href: "/admin/analitik", icon: BarChart3 },
  { label: "SEO & Redirect", href: "/admin/seo", icon: ArrowRightLeft },
  { label: "Kategori", href: "/admin/kategori", icon: Tag },
  { label: "Tokoh KEMUT", href: "/admin/tokoh", icon: Users },
  { label: "Video", href: "/admin/video", icon: Video },
  { label: "Galeri", href: "/admin/galeri", icon: ImageIcon },
  { label: "Agenda", href: "/admin/agenda", icon: CalendarDays },
  { label: "Iklan & Brand", href: "/admin/iklan", icon: Megaphone },
  { label: "Komentar", href: "/admin/komentar", icon: MessageCircle },
  { label: "Hak Akses", href: "/admin/pengguna", icon: Shield },
];

export default function AdminSidebar({ userEmail, pendingComments = 0 }) {
  const pathname = usePathname();
  const isArticleEditorRoute =
    pathname === "/admin/artikel/baru" ||
    (pathname.startsWith("/admin/artikel/") && pathname !== "/admin/artikel");

  const [collapsed, setCollapsed] = useState(isArticleEditorRoute);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "1") {
        setCollapsed(true);
      } else if (saved === "0") {
        setCollapsed(false);
      } else {
        setCollapsed(isArticleEditorRoute);
      }
    } catch {
      setCollapsed(isArticleEditorRoute);
    }
  }, [isArticleEditorRoute]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  return (
    <aside
      className={`flex w-full shrink-0 flex-col justify-between border-b border-white/10 bg-brand-night text-white transition-[width] duration-200 md:sticky md:top-0 md:h-screen md:overflow-y-auto md:border-b-0 md:border-r ${
        collapsed ? "md:w-[72px]" : "md:w-60"
      }`}
    >
      <div>
        {/* Header Brand + Controls */}
        <div
          className={`flex items-center border-b border-white/10 ${
            collapsed
              ? "justify-between px-4 py-3.5 md:flex-col md:gap-2.5 md:px-2 md:py-4"
              : "justify-between px-4 py-3.5 md:px-5 md:py-4"
          }`}
        >
          <div className={collapsed ? "md:text-center" : ""}>
            {collapsed ? (
              <>
                <span className="font-display text-lg font-bold text-white md:hidden">
                  KEMUT<span className="text-gold">NEWS</span>
                </span>
                <span
                  title="KEMUTNEWS Admin Panel"
                  className="hidden font-display text-base font-black tracking-tight text-white md:inline-block"
                >
                  K<span className="text-gold">N</span>
                </span>
              </>
            ) : (
              <div>
                <span className="font-display text-xl font-bold text-white">
                  KEMUT<span className="text-gold">NEWS</span>
                </span>
                <p className="mt-0.5 text-[10px] uppercase tracking-wider text-white/45">
                  Admin Panel
                </p>
              </div>
            )}
          </div>

          <div
            className={`flex items-center gap-1.5 ${
              collapsed ? "md:flex-col md:gap-2" : ""
            }`}
          >
            <ThemeToggle />
            <button
              type="button"
              onClick={toggleCollapsed}
              title={collapsed ? "Perbesar Menu Sidebar" : "Perkecil Menu Sidebar"}
              aria-label={collapsed ? "Perbesar Menu Sidebar" : "Perkecil Menu Sidebar"}
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:border-gold hover:text-gold md:flex"
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Tutup menu admin" : "Buka menu admin"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:border-gold hover:text-gold md:hidden"
            >
              {mobileOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className={`${mobileOpen ? "block" : "hidden"} px-2.5 py-3 md:block`}>
          {NAV.map((item) => {
            const active =
              item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                className={`relative mb-1 flex items-center rounded-card text-sm font-medium transition ${
                  collapsed
                    ? "gap-3 px-3 py-2.5 md:justify-center md:px-2 md:py-2.5"
                    : "gap-3 px-3 py-2.5"
                } ${
                  active ? "bg-gold text-[#141b2b]" : "text-white/75 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={17} strokeWidth={1.75} className="shrink-0" />
                <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
                {item.href === "/admin/komentar" && pendingComments > 0 && (
                  <span
                    className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white ${
                      collapsed ? "ml-auto md:absolute md:right-1.5 md:top-1 md:h-4 md:min-w-4 md:px-1 md:text-[9px]" : "ml-auto"
                    }`}
                  >
                    {pendingComments}
                  </span>
                )}
              </Link>
            );
          })}
          <Link
            href="/"
            target="_blank"
            title="Lihat Situs"
            aria-label="Lihat Situs"
            className={`mt-1 flex items-center rounded-card text-sm font-medium text-white/75 transition hover:bg-white/5 hover:text-white ${
              collapsed
                ? "gap-3 px-3 py-2.5 md:justify-center md:px-2 md:py-2.5"
                : "gap-3 px-3 py-2.5"
            }`}
          >
            <ExternalLink size={17} strokeWidth={1.75} className="shrink-0" />
            <span className={collapsed ? "md:hidden" : ""}>Lihat Situs</span>
          </Link>
        </nav>
      </div>

      {/* Footer User & Logout */}
      <div
        className={`${mobileOpen ? "block" : "hidden"} border-t border-white/10 md:block ${
          collapsed ? "px-5 py-4 md:px-2 md:py-4" : "px-5 py-4"
        }`}
      >
        {!collapsed && <p className="truncate text-xs text-white/45">{userEmail}</p>}
        <div className={collapsed ? "md:hidden" : "hidden"}>
          <p className="truncate text-xs text-white/45">{userEmail}</p>
        </div>
        <div className="hidden md:block">
          <LogoutButton compact={collapsed} />
        </div>
        <div className="md:hidden">
          <LogoutButton compact={false} />
        </div>
      </div>
    </aside>
  );
}