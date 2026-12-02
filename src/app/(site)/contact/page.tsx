import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { WhatsappIcon } from "@/components/site/BrandIcons";
import { getSettings } from "@/lib/db";

export const metadata: Metadata = { title: "ଯୋଗାଯୋଗ / Contact" };

export default async function ContactPage() {
  const s = await getSettings();
  const rows = [
    s.address && { Icon: MapPin, label: "ଠିକଣା / Address", value: s.address },
    s.phone && { Icon: Phone, label: "ଫୋନ୍ / Phone", value: s.phone, href: `tel:${s.phone}` },
    s.email && { Icon: Mail, label: "ଇମେଲ୍ / Email", value: s.email, href: `mailto:${s.email}` },
    s.whatsapp && { Icon: WhatsappIcon, label: "WhatsApp", value: s.whatsapp, href: `https://wa.me/${s.whatsapp.replace(/\D/g, "")}` },
  ].filter(Boolean) as { Icon: React.ComponentType<{ className?: string }>; label: string; value: string; href?: string }[];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="headline text-3xl font-bold">
        <span className="border-b-4 border-brand">ଯୋଗାଯୋଗ</span>
      </h1>
      <p className="mt-4 text-gray-600">ଖବର, ବିଜ୍ଞାପନ କିମ୍ବା ମତାମତ ପାଇଁ ଆମ ସହ ଯୋଗାଯୋଗ କରନ୍ତୁ।</p>
      {rows.length === 0 ? (
        <p className="mt-8 text-gray-500">Contact details will be added soon.</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {rows.map(({ Icon, label, value, href }) => (
            <div key={label} className="flex gap-4 rounded-xl border border-gray-100 p-5 shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-gray-400">{label}</p>
                {href ? (
                  <a href={href} className="font-semibold text-ink hover:text-brand">{value}</a>
                ) : (
                  <p className="whitespace-pre-line font-semibold text-ink">{value}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
