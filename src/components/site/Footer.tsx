import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { Category, Settings } from "@/lib/types";
import { FacebookIcon, InstagramIcon, WhatsappIcon, XIcon, YoutubeIcon } from "./BrandIcons";

export default function Footer({ settings, categories }: { settings: Settings; categories: Category[] }) {
  const socials = [
    { href: settings.facebook, Icon: FacebookIcon, label: "Facebook" },
    { href: settings.youtube, Icon: YoutubeIcon, label: "YouTube" },
    { href: settings.twitter, Icon: XIcon, label: "X" },
    { href: settings.instagram, Icon: InstagramIcon, label: "Instagram" },
    { href: settings.whatsapp ? `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}` : "", Icon: WhatsappIcon, label: "WhatsApp" },
  ].filter((s) => s.href);

  return (
    <footer className="mt-16 bg-ink text-white/75">
      <div className="h-1.5 bg-gradient-to-r from-brand via-brand-dark to-navy" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <div className="inline-block rounded-lg bg-white px-4 py-3">
            <img src="/logo-green.jpg" alt={settings.siteName} className="h-12 w-auto" />
          </div>
          <p className="mt-4 text-sm leading-relaxed">{settings.about}</p>
          {socials.length > 0 && (
            <div className="mt-5 flex gap-2">
              {socials.map(({ href, Icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-brand hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-5">
          <h3 className="headline mb-4 text-lg font-bold text-white">ବିଭାଗ</h3>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
            <li>
              <Link href="/epaper" className="hover:text-white">ଇ-ପେପର</Link>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/category/${c.slug}`} className="hover:text-white">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-3">
          <h3 className="headline mb-4 text-lg font-bold text-white">ଯୋଗାଯୋଗ</h3>
          <ul className="space-y-3 text-sm">
            {settings.address && (
              <li className="flex gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> <span className="whitespace-pre-line">{settings.address}</span>
              </li>
            )}
            {settings.phone && (
              <li className="flex gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> <a href={`tel:${settings.phone}`} className="hover:text-white">{settings.phone}</a>
              </li>
            )}
            {settings.email && (
              <li className="flex gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> <a href={`mailto:${settings.email}`} className="hover:text-white">{settings.email}</a>
              </li>
            )}
            <li className="flex gap-4 pt-2">
              <Link href="/about" className="hover:text-white">ଆମ ବିଷୟରେ</Link>
              <Link href="/contact" className="hover:text-white">ଯୋଗାଯୋଗ</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-white/50 sm:flex-row">
          <span>
            © {new Date().getFullYear()} {settings.siteName} {settings.siteNameEn}. ସମସ୍ତ ଅଧିକାର ସଂରକ୍ଷିତ।
          </span>
          <Link href="/admin/login" className="hover:text-white">Staff login</Link>
        </div>
      </div>
    </footer>
  );
}
