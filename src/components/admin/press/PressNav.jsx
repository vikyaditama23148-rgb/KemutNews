"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  Newspaper,
  BookCopy,
  LayoutTemplate,
  History,
  Settings,
  AlertTriangle,
} from "lucide-react";

const PRESS_TABS = [
  { label: "Overview", href: "/admin/kemut-press", icon: LayoutDashboard, exact: true },
  { label: "Create Newspaper", href: "/admin/kemut-press/create", icon: PlusCircle },
  { label: "My Newspapers", href: "/admin/kemut-press/newspapers", icon: Newspaper },
  { label: "Newspaper Editions", href: "/admin/kemut-press/editions", icon: BookCopy },
  { label: "Templates", href: "/admin/kemut-press/templates", icon: LayoutTemplate },
  { label: "Export History", href: "/admin/kemut-press/exports", icon: History },
  { label: "Settings", href: "/admin/kemut-press/settings", icon: Settings },
];

export default function PressNav({ title, subtitle, actionSlot }) {
  const pathname = usePathname();

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cream-line pb-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-2 rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-brand-primary">
            KEMUT PRESS · Publishing Studio
          </div>
          {title && <h1 className="font-display text-2xl font-bold text-ink">{title}</h1>}
          {subtitle && <p className="mt-1 max-w-2xl text-sm text-stone">{subtitle}</p>}
        </div>
        {actionSlot && <div className="flex flex-wrap items-center gap-2">{actionSlot}</div>}
      </div>

      <nav
        aria-label="Navigasi KEMUT PRESS"
        className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-1.5 shadow-sm"
      >
        {PRESS_TABS.map((tab) => {
          const active = tab.exact
            ? pathname === tab.href
            : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-brand-night text-white shadow-sm dark:bg-brand-primary"
                  : "text-stone hover:bg-brand-surfaceLow hover:text-ink"
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function PressMigrationNotice() {
  return (
    <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-xs leading-relaxed text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
      <div className="mb-1.5 flex items-center gap-2 font-bold">
        <AlertTriangle size={16} />
        Skema Database KEMUT PRESS Belum Diaktifkan
      </div>
      <p>
        Untuk menyimpan proyek surat kabar, edisi multi-artikel, template kustom, dan riwayat ekspor secara permanen, jalankan migrasi{" "}
        <code>supabase/migrations/20261222_kemut_press.sql</code> di{" "}
        <strong>Supabase Dashboard → SQL Editor</strong>.
      </p>
    </div>
  );
}
