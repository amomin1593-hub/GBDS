"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays, ClipboardList, Droplet, FileSpreadsheet, HeartHandshake, LayoutDashboard, Menu, NotebookPen,
  ImageIcon, ShieldCheck, Siren, Users, X,
} from "lucide-react";
import { DropMark } from "@/components/site/Logo";
import { usePortal } from "./PortalContext";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/requests", label: "Blood requests", icon: Siren },
  { href: "/dashboard/donors", label: "Donors", icon: Droplet },
  { href: "/dashboard/donations", label: "Donations", icon: HeartHandshake },
  { href: "/dashboard/events", label: "Events", icon: CalendarDays },
  { href: "/dashboard/tasks", label: "Tasks", icon: ClipboardList },
  { href: "/dashboard/meetings", label: "Meetings", icon: NotebookPen },
  { href: "/dashboard/team", label: "Executive team", icon: Users },
  { href: "/dashboard/import", label: "Import from Excel", icon: FileSpreadsheet, editorsOnly: true },
  { href: "/dashboard/access-requests", label: "Access requests", icon: ShieldCheck, adminsOnly: true },
  { href: "/dashboard/homepage", label: "Homepage image", icon: ImageIcon, adminsOnly: true },
];

export function Sidebar({ openRequests }: { openRequests: number }) {
  const pathname = usePathname();
  const { profile, canEdit } = usePortal();
  const [open, setOpen] = useState(false);

  const links = (
    <nav className="flex flex-col gap-0.5 p-3" aria-label="Portal">
      {nav.filter((n) => (!n.editorsOnly || canEdit) && (!n.adminsOnly || profile.access_level === "Admin")).map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-[14px] transition-colors ${
              active ? "bg-white/12 font-semibold text-white" : "text-white/70 hover:bg-white/6 hover:text-white"}`}>
            <Icon className={`h-[18px] w-[18px] ${active ? "text-white" : "text-white/55"}`} aria-hidden="true" />
            <span className="flex-1">{label}</span>
            {href === "/dashboard/requests" && openRequests > 0 && (
              <span className="tabular rounded bg-blood px-1.5 text-[12px] font-semibold text-white">{openRequests}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-white/10 p-4">
      <p className="truncate text-sm font-semibold text-white">{profile.full_name}</p>
      <p className="truncate text-xs text-white/55">{profile.designation}, {profile.access_level.toLowerCase()} access</p>
      <div className="mt-3 flex gap-2">
        <Link href="/" className="btn btn-sm flex-1 border-white/20 bg-transparent text-white/80 hover:border-white/60 hover:text-white">Public site</Link>
        <form action="/auth/signout" method="post" className="flex-1">
          <button className="btn btn-sm w-full border-white/20 bg-transparent text-white/80 hover:border-white/60 hover:text-white">Sign out</button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-ink px-4 lg:hidden print:hidden">
        <Link href="/dashboard" className="flex items-center gap-2 text-white">
          <DropMark className="h-6 w-6" /><span className="type-label text-lg">GBDS portal</span>
        </Link>
        <button className="btn btn-sm bg-transparent text-white" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-ink/50" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-ink">
            <div className="flex h-14 items-center justify-between px-4">
              <span className="type-label text-lg text-white">GBDS portal</span>
              <button className="btn btn-sm bg-transparent text-white" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto">{links}</div>
            {footer}
          </aside>
        </div>
      )}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-ink lg:flex print:!hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-5 py-5">
          <DropMark />
          <span className="leading-tight">
            <span className="block type-label text-[19px] text-white">GBDS portal</span>
            <span className="block text-[11.5px] text-white/55">Record management, 2026–2027</span>
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto">{links}</div>
        {footer}
      </aside>
    </>
  );
}
