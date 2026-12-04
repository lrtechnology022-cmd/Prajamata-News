"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ExternalLink, FileText, LayoutDashboard, LogOut, Menu, Newspaper, PenSquare, Settings, Tags, UserCircle, Users, X } from "lucide-react";
import { can, ROLE_LABELS } from "@/lib/roles";
import type { PublicUser } from "@/lib/types";

export default function Sidebar({ user, pending }: { user: PublicUser; pending: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/admin", label: "Dashboard", Icon: LayoutDashboard, show: true },
    { href: "/admin/articles/new", label: "Write news", Icon: PenSquare, show: true },
    { href: "/admin/articles", label: can(user.role, "article.editAny") ? "All news & blogs" : "My news & blogs", Icon: FileText, show: true, badge: pending },
    { href: "/admin/epaper", label: "E-Paper (PDF)", Icon: Newspaper, show: can(user.role, "epaper.manage") },
    { href: "/admin/categories", label: "Categories", Icon: Tags, show: can(user.role, "category.manage") },
    { href: "/admin/users", label: "Staff & roles", Icon: Users, show: can(user.role, "user.manage") },
    { href: "/admin/settings", label: "Website settings", Icon: Settings, show: can(user.role, "settings.manage") },
    { href: "/admin/profile", label: "My profile", Icon: UserCircle, show: true },
  ].filter((l) => l.show);

  const active = (href: string) =>
    href === "/admin" ? pathname === "/admin" : href === "/admin/articles" ? pathname === href || /^\/admin\/articles\/(?!new)/.test(pathname) : pathname.startsWith(href);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const nav = (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-5 py-5">
        <div className="rounded-lg bg-white px-3 py-2">
          <img src="/logo-green.jpg" alt="ପ୍ରଜାମତ" className="mx-auto h-10 w-auto" />
        </div>
        <p className="mt-2 text-center text-[11px] font-semibold uppercase tracking-[0.25em] text-white/40">Newsroom</p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {links.map(({ href, label, Icon, badge }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              active(href) ? "bg-brand text-white shadow" : "text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon className="h-4.5 w-4.5" />
            <span className="flex-1">{label}</span>
            {!!badge && <span className="rounded-full bg-amber-400 px-2 text-xs font-bold text-ink">{badge}</span>}
          </Link>
        ))}
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white">
          <ExternalLink className="h-4.5 w-4.5" /> View website
        </a>
      </nav>
      <div className="border-t border-white/10 p-4">
        <p className="truncate text-sm font-semibold text-white">{user.name}</p>
        <p className="truncate text-xs text-white/50">{ROLE_LABELS[user.role]}</p>
        <button onClick={logout} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 py-2 text-sm text-white/80 hover:bg-white/20">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-40 flex items-center justify-between bg-ink px-4 py-2.5 text-white lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu className="h-6 w-6" />
        </button>
        <span className="text-sm font-semibold">Prajamata Newsroom</span>
        <span className="w-6" />
      </div>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-ink lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-ink">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-3 text-white/70" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}
