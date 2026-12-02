import Link from "next/link";
import { BookOpen, Newspaper } from "lucide-react";
import { CompactCard, EmptyState, HeroCard, SectionTitle, StandardCard } from "@/components/site/Cards";
import { EpaperThumb } from "@/components/site/EpaperCard";
import { listCategories, publishedArticles, publishedEpapers } from "@/lib/db";
import { formatEditionDate, weekdayOdia } from "@/lib/format";

export default async function HomePage() {
  const [articles, categories, epapers] = await Promise.all([publishedArticles(), listCategories(), publishedEpapers()]);
  const catById = new Map(categories.map((c) => [c.id, c]));

  const lead = articles.find((a) => a.featured) ?? articles[0];
  const rest = articles.filter((a) => a !== lead);
  const top = rest.slice(0, 4);
  const latest = rest.slice(4, 10);
  const latestEpaper = epapers[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {lead ? (
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <HeroCard a={lead} cat={catById.get(lead.categoryId)} />
          </div>
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white px-4 shadow-sm">
            <h2 className="headline flex items-center gap-2 py-3 text-lg font-bold text-ink">
              <span className="h-5 w-1.5 rounded bg-brand" /> ମୁଖ୍ୟ ଖବର
            </h2>
            {top.length ? (
              top.map((a) => <CompactCard key={a.id} a={a} cat={catById.get(a.categoryId)} />)
            ) : (
              <p className="py-6 text-sm text-gray-500">ଅଧିକ ଖବର ଶୀଘ୍ର ଆସୁଛି।</p>
            )}
          </div>
        </section>
      ) : (
        <EmptyState title="ଖବର ଶୀଘ୍ର ଆସୁଛି" text="No news has been published yet. Read today's e-paper meanwhile." />
      )}

      {/* E-paper strip */}
      {latestEpaper && (
        <section className="mt-12 overflow-hidden rounded-2xl bg-gradient-to-br from-ink via-[#24131a] to-brand-dark text-white shadow-xl">
          <div className="grid items-center gap-8 p-6 md:grid-cols-[220px_1fr] md:p-10">
            <Link href={`/epaper/${latestEpaper.id}`} className="group mx-auto block w-44 md:w-full">
              <div className="aspect-[3/4] overflow-hidden rounded-md bg-white shadow-2xl ring-4 ring-white/10 transition group-hover:scale-[1.03]">
                <EpaperThumb ep={latestEpaper} />
              </div>
            </Link>
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-white/60">
                <Newspaper className="h-4 w-4" /> ଆଜିର ଇ-ପେପର
              </p>
              <h2 className="headline mt-2 text-3xl font-bold md:text-4xl">
                {weekdayOdia(latestEpaper.date)}, {formatEditionDate(latestEpaper.date)}
              </h2>
              <p className="mt-2 text-white/70">
                {latestEpaper.edition} · {latestEpaper.pages} ପୃଷ୍ଠା — ଖବରକାଗଜ ଯେମିତି ଛପା ହୋଇଛି, ଠିକ୍ ସେମିତି ପଢ଼ନ୍ତୁ। ଜୁମ୍ କରି ପଢ଼ିବା ସୁବିଧା ସହିତ।
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`/epaper/${latestEpaper.id}`}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-ink transition hover:bg-brand hover:text-white"
                >
                  <BookOpen className="h-5 w-5" /> ଇ-ପେପର ପଢ଼ନ୍ତୁ
                </Link>
                <Link href="/epaper" className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3 font-semibold hover:bg-white/10">
                  ପୁରୁଣା ସଂସ୍କରଣ
                </Link>
              </div>
              {epapers.length > 1 && (
                <div className="no-scrollbar mt-8 flex gap-3 overflow-x-auto">
                  {epapers.slice(1, 7).map((ep) => (
                    <Link key={ep.id} href={`/epaper/${ep.id}`} className="w-20 shrink-0 text-center text-xs text-white/70 hover:text-white">
                      <div className="aspect-[3/4] overflow-hidden rounded bg-white">
                        <EpaperThumb ep={ep} />
                      </div>
                      <span className="mt-1 block">{formatEditionDate(ep.date)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {latest.length > 0 && (
        <section className="mt-12">
          <SectionTitle title="ସର୍ବଶେଷ ଖବର" sub="Latest" />
          <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((a) => (
              <StandardCard key={a.id} a={a} cat={catById.get(a.categoryId)} />
            ))}
          </div>
        </section>
      )}

      {categories.map((cat) => {
        const items = articles.filter((a) => a.categoryId === cat.id).slice(0, 5);
        if (items.length === 0) return null;
        const [first, ...others] = items;
        return (
          <section key={cat.id} className="mt-12">
            <SectionTitle title={cat.name} sub={cat.nameEn} href={`/category/${cat.slug}`} />
            <div className="grid gap-6 lg:grid-cols-2">
              <StandardCard a={first} />
              <div className="divide-y divide-gray-100">
                {others.length ? others.map((a) => <CompactCard key={a.id} a={a} />) : null}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
