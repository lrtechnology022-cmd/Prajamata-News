import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, PenSquare, Search, Star, Zap } from "lucide-react";
import { btn, inputCls, PageHeader, StatusBadge } from "@/components/admin/ui";
import { requirePageUser } from "@/lib/auth";
import { listArticles, listCategories } from "@/lib/db";
import { formatDateEn } from "@/lib/format";
import { can } from "@/lib/roles";
import type { ArticleStatus } from "@/lib/types";

export const metadata: Metadata = { title: "News & blogs" };

const TABS: { key: "" | ArticleStatus; label: string }[] = [
  { key: "", label: "All" },
  { key: "pending", label: "Waiting for review" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Drafts" },
  { key: "rejected", label: "Sent back" },
];

export default async function ArticlesPage({ searchParams }: PageProps<"/admin/articles">) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const status = (typeof sp.status === "string" ? sp.status : "") as "" | ArticleStatus;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const editor = can(user.role, "article.editAny");
  const [all, cats] = await Promise.all([listArticles(), listCategories()]);
  const catName = new Map(cats.map((c) => [c.id, c.name]));
  const mine = editor ? all : all.filter((a) => a.authorId === user.id);
  const rows = mine
    .filter((a) => !status || a.status === status)
    .filter((a) => !q || `${a.title} ${a.authorName} ${a.tags.join(" ")}`.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <>
      <PageHeader title={editor ? "All news & blogs" : "My news & blogs"} sub={`${rows.length} of ${mine.length} shown`}>
        <Link href="/admin/articles/new" className={btn.primary}>
          <PenSquare className="h-4 w-4" /> Write news
        </Link>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-white p-1 shadow-sm ring-1 ring-gray-200">
          {TABS.map((t) => {
            const n = t.key ? mine.filter((a) => a.status === t.key).length : mine.length;
            return (
              <Link
                key={t.key}
                href={`/admin/articles${t.key ? `?status=${t.key}` : ""}`}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${status === t.key ? "bg-ink text-white" : "text-gray-600 hover:bg-gray-100"}`}
              >
                {t.label} <span className="opacity-60">({n})</span>
              </Link>
            );
          })}
        </div>
        <form className="relative w-full sm:w-64">
          {status && <input type="hidden" name="status" value={status} />}
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input name="q" defaultValue={q} placeholder="Search headline, author, tag" className={`${inputCls} pl-9`} />
        </form>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">Nothing here yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map((a) => (
              <li key={a.id} className="flex items-center gap-4 p-3 hover:bg-gray-50">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-md bg-gray-100">
                  {a.cover && <img src={a.cover.url} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/articles/${a.id}`} className="line-clamp-2 font-semibold text-ink hover:text-brand">
                    {a.featured && <Star className="mr-1 inline h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
                    {a.breaking && <Zap className="mr-1 inline h-3.5 w-3.5 fill-brand text-brand" />}
                    {a.title || "(no headline)"}
                  </Link>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {catName.get(a.categoryId) ?? "No category"} · {a.authorName} · updated {formatDateEn(a.updatedAt, true)}
                  </p>
                </div>
                <StatusBadge status={a.status} />
                {a.status === "published" && (
                  <a href={`/news/${a.id}`} target="_blank" className="hidden text-gray-400 hover:text-brand sm:block" aria-label="View on website">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
