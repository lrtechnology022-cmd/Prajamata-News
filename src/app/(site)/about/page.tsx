import type { Metadata } from "next";
import { getSettings } from "@/lib/db";

export const metadata: Metadata = { title: "ଆମ ବିଷୟରେ / About" };

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <img src="/logo-green.jpg" alt={s.siteName} className="mx-auto h-24 w-auto" />
      <p className="headline mt-4 text-center text-lg italic text-gray-500">{s.tagline}</p>
      <h1 className="headline mt-10 text-3xl font-bold">ଆମ ବିଷୟରେ</h1>
      <p className="news-body mt-4 whitespace-pre-line">{s.about}</p>
    </div>
  );
}
