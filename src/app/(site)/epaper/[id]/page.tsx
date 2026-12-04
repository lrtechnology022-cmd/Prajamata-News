import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import EpaperCard from "@/components/site/EpaperCard";
import EpaperViewer from "@/components/site/EpaperViewer";
import { getCurrentUser } from "@/lib/auth";
import { getEpaper, publishedEpapers } from "@/lib/db";
import { formatEditionDate, weekdayOdia } from "@/lib/format";
import { can } from "@/lib/roles";

async function load(id: string) {
  const ep = await getEpaper(id);
  if (!ep) return null;
  if (ep.status === "published") return ep;
  // Staff can preview hidden editions.
  const user = await getCurrentUser();
  return user && can(user.role, "epaper.manage") && ep.status !== "uploading" ? ep : null;
}

export async function generateMetadata({ params }: PageProps<"/epaper/[id]">): Promise<Metadata> {
  const ep = await load((await params).id);
  if (!ep) return { title: "Not found" };
  const title = `ଇ-ପେପର ${formatEditionDate(ep.date)} – ${ep.edition}`;
  return { title, openGraph: { title, images: ep.thumbUrl ? [ep.thumbUrl] : ["/logo-green.jpg"] } };
}

export default async function EpaperReadPage({ params }: PageProps<"/epaper/[id]">) {
  const ep = await load((await params).id);
  if (!ep) notFound();
  const all = await publishedEpapers();
  const idx = all.findIndex((e) => e.id === ep.id);
  const newer = idx > 0 ? all[idx - 1] : null;
  const older = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
  const others = all.filter((e) => e.id !== ep.id).slice(0, 6);

  return (
    <div className="mx-auto max-w-[1600px] px-2 py-4 md:px-4">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">ଇ-ପେପର · E-Paper</p>
          <h1 className="headline text-2xl font-bold text-ink md:text-3xl">
            {weekdayOdia(ep.date)}, {formatEditionDate(ep.date)}
          </h1>
          <p className="text-sm text-gray-500">
            {ep.edition}
            {ep.title ? ` · ${ep.title}` : ""}
            {ep.status !== "published" && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-amber-800">Hidden – staff preview</span>}
          </p>
        </div>
        <div className="flex gap-2 text-sm">
          {older && (
            <Link href={`/epaper/${older.id}`} className="flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1.5 hover:border-brand hover:text-brand">
              <ChevronLeft className="h-4 w-4" /> ପୂର୍ବ ଦିନ
            </Link>
          )}
          {newer && (
            <Link href={`/epaper/${newer.id}`} className="flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1.5 hover:border-brand hover:text-brand">
              ପର ଦିନ <ChevronRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      <EpaperViewer
        id={ep.id}
        chunkCount={ep.chunkCount}
        size={ep.size}
        title={`${formatEditionDate(ep.date)} · ${ep.edition}`}
        fileName={`Prajamata-${ep.date}-${ep.edition.replace(/[^\p{L}\p{N}]+/gu, "-")}.pdf`}
      />

      {others.length > 0 && (
        <section className="mx-auto mt-12 max-w-7xl px-2">
          <h2 className="headline mb-5 text-2xl font-bold">ଅନ୍ୟ ସଂସ୍କରଣ</h2>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
            {others.map((e) => (
              <EpaperCard key={e.id} ep={e} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
