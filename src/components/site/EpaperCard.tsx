import Link from "next/link";
import { BookOpen } from "lucide-react";
import { formatEditionDate } from "@/lib/format";
import type { Epaper } from "@/lib/types";

export function EpaperThumb({ ep, className = "" }: { ep: Epaper; className?: string }) {
  return ep.thumbUrl ? (
    <img src={ep.thumbUrl} alt={`${ep.edition} ${ep.date}`} loading="lazy" className={`h-full w-full object-cover object-top ${className}`} />
  ) : (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-paper ${className}`}>
      <img src="/logo-green.jpg" alt="" className="w-3/4" />
      <span className="text-xs text-gray-500">{formatEditionDate(ep.date)}</span>
    </div>
  );
}

export default function EpaperCard({ ep }: { ep: Epaper }) {
  return (
    <Link href={`/epaper/${ep.id}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition group-hover:-translate-y-1 group-hover:shadow-xl">
        <EpaperThumb ep={ep} className="card-img" />
        <div className="absolute inset-0 flex items-center justify-center bg-ink/0 opacity-0 transition group-hover:bg-ink/40 group-hover:opacity-100">
          <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink">
            <BookOpen className="h-4 w-4" /> ପଢ଼ନ୍ତୁ
          </span>
        </div>
      </div>
      <p className="mt-2 font-semibold text-ink group-hover:text-brand">{formatEditionDate(ep.date)}</p>
      <p className="text-xs text-gray-500">
        {ep.edition} · {ep.pages} ପୃଷ୍ଠା
      </p>
    </Link>
  );
}
