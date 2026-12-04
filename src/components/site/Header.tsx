import Link from "next/link";
import { Newspaper, UserCircle } from "lucide-react";
import { formatDateEn, formatDateOdia, todayYmd, weekdayOdia } from "@/lib/format";
import type { Category, Settings } from "@/lib/types";
import { FacebookIcon, InstagramIcon, XIcon, YoutubeIcon } from "./BrandIcons";
import NavBar from "./NavBar";

export default function Header({ settings, categories }: { settings: Settings; categories: Category[] }) {
  const now = new Date();
  const socials = [
    { href: settings.facebook, Icon: FacebookIcon, label: "Facebook" },
    { href: settings.youtube, Icon: YoutubeIcon, label: "YouTube" },
    { href: settings.twitter, Icon: XIcon, label: "X" },
    { href: settings.instagram, Icon: InstagramIcon, label: "Instagram" },
  ].filter((s) => s.href);

  return (
    <header>
      <div className="bg-ink text-xs text-white/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5">
          <span>
            {weekdayOdia(todayYmd())}, {formatDateOdia(now)}
            <span className="hidden text-white/50 sm:inline"> · {formatDateEn(now)}</span>
          </span>
          <div className="flex items-center gap-3">
            {socials.map(({ href, Icon, label }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="hover:text-white">
                <Icon className="h-3.5 w-3.5" />
              </a>
            ))}
            {socials.length > 0 && <span className="h-3 w-px bg-white/20" />}
            <Link href="/admin" className="flex items-center gap-1 font-semibold hover:text-white">
              <UserCircle className="h-3.5 w-3.5" /> Admin
            </Link>
          </div>
        </div>
      </div>

      <div className="bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-4 md:py-5">
          <p className="headline hidden text-sm italic text-gray-500 md:block">{settings.tagline}</p>
          <Link href="/" className="col-start-2 block" aria-label={`${settings.siteName} home`}>
            <img src="/logo-green.jpg" alt={`${settings.siteName} ${settings.siteNameEn}`} className="h-14 w-auto md:h-20" />
          </Link>
          <div className="flex justify-end">
            <Link
              href="/epaper"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-brand px-3 py-2 text-xs font-semibold text-white shadow-md shadow-brand/30 transition hover:bg-brand-dark md:px-5 md:py-2.5 md:text-sm"
            >
              <Newspaper className="h-4 w-4" />
              <span>ଇ-ପେପର</span>
            </Link>
          </div>
        </div>
      </div>

      <NavBar categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} />
    </header>
  );
}
