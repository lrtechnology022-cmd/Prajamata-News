"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Home, Menu, Search, X } from "lucide-react";

export default function NavBar({ categories }: { categories: { slug: string; name: string }[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");

  const items = [{ href: "/epaper", label: "ଇ-ପେପର" }, ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name }))];
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    setSearchOpen(false);
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <nav className="sticky top-0 z-40 bg-brand text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center px-2 md:px-4">
        <Link href="/" aria-label="Home" className={`shrink-0 px-3 py-3 hover:bg-brand-dark ${pathname === "/" ? "bg-brand-dark" : ""}`}>
          <Home className="h-5 w-5" />
        </Link>
        <div className="no-scrollbar hidden flex-1 items-center overflow-x-auto md:flex">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              className={`shrink-0 whitespace-nowrap px-3 py-3 text-[15px] font-medium transition hover:bg-brand-dark ${
                isActive(it.href) ? "bg-brand-dark shadow-[inset_0_-3px_0_#fff]" : ""
              }`}
            >
              {it.label}
            </Link>
          ))}
        </div>
        <div className="flex-1 md:hidden" />
        <button onClick={() => setSearchOpen((v) => !v)} aria-label="Search" className="shrink-0 px-3 py-3 hover:bg-brand-dark">
          <Search className="h-5 w-5" />
        </button>
        <button onClick={() => setOpen((v) => !v)} aria-label="Menu" className="shrink-0 px-3 py-3 hover:bg-brand-dark md:hidden">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {searchOpen && (
        <form onSubmit={submit} className="border-t border-white/20 bg-brand-dark">
          <div className="mx-auto flex max-w-3xl gap-2 px-4 py-3">
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ଖବର ଖୋଜନ୍ତୁ… / Search news…"
              className="flex-1 rounded-full bg-white px-4 py-2 text-ink outline-none"
            />
            <button className="rounded-full bg-ink px-5 py-2 text-sm font-semibold">ଖୋଜନ୍ତୁ</button>
          </div>
        </form>
      )}

      {open && (
        <div className="grid grid-cols-2 gap-px border-t border-white/20 bg-white/10 md:hidden">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              onClick={() => setOpen(false)}
              className={`px-4 py-3 text-sm ${isActive(it.href) ? "bg-brand-dark font-semibold" : "bg-brand"}`}
            >
              {it.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
