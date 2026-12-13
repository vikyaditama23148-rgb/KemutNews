"use client";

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
} from "lucide-react";
import LogoutButton from "./LogoutButton";
import ThemeToggle from "../ThemeToggle";

const NAV = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Artikel", href: "/admin/artikel", icon: Newspaper },
  { label: "Alur Editorial", href: "/admin/editorial", icon: GitPullRequest },
  { label: "Template Artikel", href: "/admin/template", icon: LayoutTemplate },
  { label: "Media Library", href: "/admin/media", icon: FolderOpen },
  { label: "Analitik & SEO", href: "/admin/analitik", icon: BarChart3 },
  { label: "Kategori", href: "/admin/kategori", icon: Tag },
  { label: "Tokoh KEMUT", href: "/admin/tokoh", icon: Users },
  { label: "Video", href: "/admin/video", icon: Video },
  { label: "Galeri", href: "/admin/galeri", icon: ImageIcon },
  { label: "Agenda", href: "/admin/agenda", icon: CalendarDays },
  { label: "Komentar", href: "/admin/komentar", icon: MessageCircle },
];

export default function AdminSidebar({ userEmail, pendingComments = 0 }) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-full flex-col justify-between border-b border-white/10 bg-brand-night text-white md:min-h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <span className="font-display text-xl font-bold text-white">
              KEMUT<span className="text-gold">NEWS</span>
            </span>
            <p className="mt-0.5 text-[11px] uppercase tracking-wide text-white/45">Admin Panel</p>
          </div>
          <ThemeToggle />
        </div>
        <nav className="px-3 py-4">
          {NAV.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`mb-1 flex items-center gap-3 rounded-card px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-gold text-[#141b2b]" : "text-white/75 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={17} strokeWidth={1.75} />
                {item.label}
                {item.href === "/admin/komentar" && pendingComments > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                    {pendingComments}
                  </span>
                )}
              </Link>
            );
          })}
          <Link
            href="/"
            target="_blank"
            className="mt-1 flex items-center gap-3 rounded-card px-3 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/5 hover:text-white"
          >
            <ExternalLink size={17} strokeWidth={1.75} />
            Lihat Situs
          </Link>
        </nav>
      </div>

      <div className="border-t border-white/10 px-6 py-5">
        <p className="truncate text-xs text-white/45">{userEmail}</p>
        <LogoutButton />
      </div>
    </aside>
  );
}