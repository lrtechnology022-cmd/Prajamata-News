import type { Metadata } from "next";
import { CompactCard, EmptyState } from "@/components/site/Cards";
import { listCategories, publishedArticles } from "@/lib/db";

export const metadata: Metadata = { title: "ଖୋଜନ୍ତୁ / Search" };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim();
  const [articles, categories] = await Promise.all([publishedArticles(), listCategories()]);
  const catById = new Map(categories.map((c) => [c.id, c]));
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const results = terms.length
    ? articles.filter((a) => {
        const hay = `${a.title} ${a.summary} ${a.tags.join(" ")} ${a.location} ${a.authorName}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
    : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <form action="/search" className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="ଖବର ଖୋଜନ୍ତୁ… / Search news…"
          className="flex-1 rounded-full border border-gray-300 px-5 py-3 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <button className="rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-dark">ଖୋଜନ୍ତୁ</button>
      </form>
      {q && (
        <p className="mt-6 text-sm text-gray-500">
          &ldquo;{q}&rdquo; ପାଇଁ {results.length}ଟି ଫଳାଫଳ
        </p>
      )}
      <div className="mt-4 divide-y divide-gray-100">
        {results.map((a) => (
          <CompactCard key={a.id} a={a} cat={catById.get(a.categoryId)} />
        ))}
      </div>
      {q && results.length === 0 && (
        <div className="mt-6">
          <EmptyState title="କିଛି ମିଳିଲା ନାହିଁ" text="No matching news. Try different words." />
        </div>
      )}
    </div>
  );
}
