import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CalendarDays } from "lucide-react";
import { EmptyState } from "@/components/site/Cards";
import EpaperCard, { EpaperThumb } from "@/components/site/EpaperCard";
import { publishedEpapers } from "@/lib/db";
import { formatEditionDate, weekdayOdia } from "@/lib/format";

export const metadata: Metadata = { title: "ଇ-ପେପର / E-Paper" };

const monthLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("or-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
};

export default async function EpaperListPage({ searchParams }: PageProps<"/epaper">) {
  const sp = await searchParams;
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : "";
  const all = await publishedEpapers();
  const list = date ? all.filter((e) => e.date === date) : all;
  const latest = date ? null : all[0];
  const archive = latest ? list.slice(1) : list;

  const byMonth = new Map<string, typeof archive>();
  for (const e of archive) {
    const k = e.date.slice(0, 7);
    byMonth.set(k, [...(byMonth.get(k) ?? []), e]);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">E-Paper</p>
          <h1 className="headline text-4xl font-bold">
            <span className="border-b-4 border-brand">ଇ-ପେପର</span>
          </h1>
        </div>
        <form action="/epaper" className="flex items-center gap-2">
          <label className="flex items-center gap-2 rounded-full border border-gray-300 px-4 py-2 text-sm">
            <CalendarDays className="h-4 w-4 text-brand" />
            <input type="date" name="date" defaultValue={date} className="outline-none" />
          </label>
          <button className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark">ଦେଖନ୍ତୁ</button>
          {date && (
            <Link href="/epaper" className="text-sm text-gray-500 underline">
              ସବୁ
            </Link>
          )}
        </form>
      </div>

      {all.length === 0 && <EmptyState title="ଇ-ପେପର ଶୀଘ୍ର ଆସୁଛି" text="No e-paper has been uploaded yet." />}
      {date && list.length === 0 && <EmptyState title={`${formatEditionDate(date)} ର ଇ-ପେପର ମିଳିଲା ନାହିଁ`} text="No edition for this date." />}

      {latest && (
        <section className="mb-12 grid items-center gap-8 rounded-2xl bg-paper p-6 md:grid-cols-[260px_1fr] md:p-10">
          <Link href={`/epaper/${latest.id}`} className="group mx-auto block w-52 md:w-full">
            <div className="aspect-[3/4] overflow-hidden rounded-md border border-gray-200 bg-white shadow-xl transition group-hover:-rotate-1 group-hover:scale-[1.03]">
              <EpaperThumb ep={latest} />
            </div>
          </Link>
          <div>
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">ସର୍ବଶେଷ ସଂସ୍କରଣ</span>
            <h2 className="headline mt-3 text-3xl font-bold md:text-4xl">
              {weekdayOdia(latest.date)}, {formatEditionDate(latest.date)}
            </h2>
            <p className="mt-2 text-gray-600">
              {latest.edition} · {latest.pages} ପୃଷ୍ଠା{latest.title ? ` · ${latest.title}` : ""}
            </p>
            <Link
              href={`/epaper/${latest.id}`}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 font-semibold text-white transition hover:bg-brand"
            >
              <BookOpen className="h-5 w-5" /> ପଢ଼ନ୍ତୁ
            </Link>
          </div>
        </section>
      )}

      {[...byMonth.entries()].map(([ym, eps]) => (
        <section key={ym} className="mb-10">
          <h2 className="headline mb-5 text-xl font-bold text-gray-700">{monthLabel(ym)}</h2>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {eps.map((e) => (
              <EpaperCard key={e.id} ep={e} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
