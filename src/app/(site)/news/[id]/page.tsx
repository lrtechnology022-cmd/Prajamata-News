import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, MapPin, PenLine } from "lucide-react";
import { CompactCard, SectionTitle, StandardCard } from "@/components/site/Cards";
import Gallery from "@/components/site/Gallery";
import ShareButtons from "@/components/site/ShareButtons";
import { getArticle, listCategories, publishedArticles } from "@/lib/db";
import { formatDateEn, formatDateOdia, readingMinutes } from "@/lib/format";

async function load(id: string) {
  const a = await getArticle(id);
  return a && a.status === "published" ? a : null;
}

export async function generateMetadata({ params }: PageProps<"/news/[id]">): Promise<Metadata> {
  const a = await load((await params).id);
  if (!a) return { title: "Not found" };
  return {
    title: a.title,
    description: a.summary,
    openGraph: { title: a.title, description: a.summary, type: "article", images: a.cover ? [a.cover.url] : ["/logo-green.jpg"] },
  };
}

export default async function NewsPage({ params }: PageProps<"/news/[id]">) {
  const a = await load((await params).id);
  if (!a) notFound();
  const [categories, all] = await Promise.all([listCategories(), publishedArticles()]);
  const cat = categories.find((c) => c.id === a.categoryId);
  const related = all.filter((x) => x.id !== a.id && x.categoryId === a.categoryId).slice(0, 3);
  const latest = all.filter((x) => x.id !== a.id).slice(0, 6);
  const date = a.publishedAt ?? a.updatedAt;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-4 text-sm text-gray-500">
        <Link href="/" className="hover:text-brand">ମୂଳପୃଷ୍ଠା</Link>
        {cat && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/category/${cat.slug}`} className="hover:text-brand">{cat.name}</Link>
          </>
        )}
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        <article className="min-w-0">
          {cat && <span className="inline-block rounded bg-brand px-2.5 py-1 text-xs font-bold text-white">{cat.name}</span>}
          <h1 className="headline mt-3 text-3xl font-bold text-ink md:text-[2.6rem] md:leading-[1.3]">{a.title}</h1>
          {a.summary && <p className="mt-4 border-l-4 border-brand pl-4 text-lg leading-relaxed text-gray-700">{a.summary}</p>}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y border-gray-200 py-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
              <span className="flex items-center gap-1.5 font-semibold text-ink">
                <PenLine className="h-4 w-4 text-brand" /> {a.authorName}
              </span>
              {a.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {a.location}
                </span>
              )}
              <span className="flex items-center gap-1" title={formatDateEn(date, true)}>
                <Clock className="h-4 w-4" /> {formatDateOdia(date, true)}
              </span>
              <span>{readingMinutes(a.content)} ମିନିଟ ପଢ଼ା</span>
            </div>
            <ShareButtons title={a.title} path={`/news/${a.id}`} />
          </div>

          {a.cover && (
            <figure className="mt-6">
              <img src={a.cover.url} alt={a.title} className="w-full rounded-xl object-cover shadow-md" />
              {a.cover.caption && <figcaption className="mt-2 text-center text-sm text-gray-500">{a.cover.caption}</figcaption>}
            </figure>
          )}

          <div className="news-body mt-8" dangerouslySetInnerHTML={{ __html: a.content }} />

          {a.gallery.length > 0 && (
            <section className="mt-10">
              <h2 className="headline mb-4 text-xl font-bold">ଫଟୋ ଗ୍ୟାଲେରୀ</h2>
              <Gallery photos={a.gallery} />
            </section>
          )}

          {a.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {a.tags.map((t) => (
                <Link key={t} href={`/search?q=${encodeURIComponent(t)}`} className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700 hover:bg-brand hover:text-white">
                  #{t}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-8 rounded-xl bg-paper p-5">
            <ShareButtons title={a.title} path={`/news/${a.id}`} />
          </div>

          {related.length > 0 && (
            <section className="mt-12">
              <SectionTitle title="ସମ୍ବନ୍ଧିତ ଖବର" />
              <div className="grid gap-6 sm:grid-cols-3">
                {related.map((r) => (
                  <StandardCard key={r.id} a={r} showSummary={false} />
                ))}
              </div>
            </section>
          )}
        </article>

        <aside className="lg:sticky lg:top-16 lg:self-start">
          <div className="rounded-xl border border-gray-100 p-4 shadow-sm">
            <h2 className="headline flex items-center gap-2 pb-2 text-lg font-bold">
              <span className="h-5 w-1.5 rounded bg-brand" /> ସର୍ବଶେଷ
            </h2>
            <div className="divide-y divide-gray-100">
              {latest.map((x, i) => (
                <CompactCard key={x.id} a={x} index={i + 1} />
              ))}
            </div>
          </div>
          <Link href="/epaper" className="mt-6 block overflow-hidden rounded-xl bg-gradient-to-br from-brand to-brand-dark p-6 text-white shadow-lg">
            <p className="text-sm text-white/70">ଆଜିର ଖବରକାଗଜ</p>
            <p className="headline mt-1 text-2xl font-bold">ଇ-ପେପର ପଢ଼ନ୍ତୁ →</p>
          </Link>
        </aside>
      </div>
    </div>
  );
}
