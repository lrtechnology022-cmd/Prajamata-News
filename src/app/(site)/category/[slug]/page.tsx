import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState, HeroCard, StandardCard } from "@/components/site/Cards";
import { listCategories, publishedArticles } from "@/lib/db";

const PER_PAGE = 18;

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = (await listCategories()).find((x) => x.slug === slug);
  return { title: c ? `${c.name} (${c.nameEn})` : "Not found" };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const cat = (await listCategories()).find((c) => c.slug === slug);
  if (!cat) notFound();
  const all = (await publishedArticles()).filter((a) => a.categoryId === cat.id);
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const items = all.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const [lead, ...rest] = items;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 border-b-2 border-ink pb-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">{cat.nameEn}</p>
        <h1 className="headline text-4xl font-bold text-ink">
          <span className="border-b-4 border-brand">{cat.name}</span>
        </h1>
      </div>

      {!lead ? (
        <EmptyState title="ଏହି ବିଭାଗରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଖବର ନାହିଁ" text="No news in this section yet." />
      ) : (
        <>
          {page === 1 ? (
            <div className="mb-10">
              <HeroCard a={lead} cat={cat} />
            </div>
          ) : null}
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {(page === 1 ? rest : items).map((a) => (
              <StandardCard key={a.id} a={a} />
            ))}
          </div>
        </>
      )}

      {pages > 1 && (
        <div className="mt-12 flex justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/category/${cat.slug}${p > 1 ? `?page=${p}` : ""}`}
              className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold ${p === page ? "bg-brand text-white" : "bg-gray-100 hover:bg-gray-200"}`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
