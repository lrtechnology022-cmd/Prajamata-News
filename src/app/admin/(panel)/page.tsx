import Link from "next/link";
import { CheckCircle2, Clock, FileText, Newspaper, PenSquare, Upload, XCircle } from "lucide-react";
import { Card, PageHeader, StatusBadge, btn } from "@/components/admin/ui";
import { requirePageUser } from "@/lib/auth";
import { listArticles, listEpapers } from "@/lib/db";
import { formatDateEn, formatEditionDate } from "@/lib/format";
import { can, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/roles";

export default async function Dashboard() {
  const user = await requirePageUser();
  const editor = can(user.role, "article.editAny");
  const all = await listArticles();
  const mine = editor ? all : all.filter((a) => a.authorId === user.id);
  const count = (s: string) => mine.filter((a) => a.status === s).length;
  const epapers = can(user.role, "epaper.manage") ? await listEpapers() : [];
  const queue = editor ? all.filter((a) => a.status === "pending") : [];
  const sentBack = mine.filter((a) => a.status === "rejected" && a.authorId === user.id);
  const recent = [...mine].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 8);

  const stats = [
    { label: "Published", value: count("published"), Icon: CheckCircle2, cls: "text-emerald-600 bg-emerald-50", href: "/admin/articles?status=published" },
    { label: "Waiting for review", value: count("pending"), Icon: Clock, cls: "text-amber-600 bg-amber-50", href: "/admin/articles?status=pending" },
    { label: "Drafts", value: count("draft"), Icon: FileText, cls: "text-gray-600 bg-gray-100", href: "/admin/articles?status=draft" },
    { label: "Sent back", value: count("rejected"), Icon: XCircle, cls: "text-red-600 bg-red-50", href: "/admin/articles?status=rejected" },
  ];

  return (
    <>
      <PageHeader title={`Namaskar, ${user.name.split(" ")[0]} 🙏`} sub={`${ROLE_LABELS[user.role]} — ${ROLE_DESCRIPTIONS[user.role]}`}>
        <Link href="/admin/articles/new" className={btn.primary}>
          <PenSquare className="h-4 w-4" /> Write news
        </Link>
        {can(user.role, "epaper.manage") && (
          <Link href="/admin/epaper" className={btn.dark}>
            <Upload className="h-4 w-4" /> Upload e-paper
          </Link>
        )}
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, Icon, cls, href }) => (
          <Link key={label} href={href} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">
            <span className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${cls}`}>
              <Icon className="h-5 w-5" />
            </span>
            <p className="mt-3 text-3xl font-bold">{value}</p>
            <p className="text-sm text-gray-500">{label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {editor && (
            <Card>
              <h2 className="mb-3 flex items-center gap-2 font-bold">
                <Clock className="h-4 w-4 text-amber-500" /> Review queue
              </h2>
              {queue.length === 0 ? (
                <p className="text-sm text-gray-500">Nothing is waiting for review. 🎉</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {queue.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{a.title || "(no headline)"}</p>
                        <p className="text-xs text-gray-500">
                          by {a.authorName} · {formatDateEn(a.updatedAt, true)}
                        </p>
                      </div>
                      <Link href={`/admin/articles/${a.id}`} className={btn.ghost}>
                        Review
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {sentBack.length > 0 && (
            <Card className="border-red-200">
              <h2 className="mb-3 flex items-center gap-2 font-bold text-red-700">
                <XCircle className="h-4 w-4" /> Sent back to you — please revise
              </h2>
              <ul className="divide-y divide-gray-100">
                {sentBack.map((a) => (
                  <li key={a.id} className="py-2.5">
                    <Link href={`/admin/articles/${a.id}`} className="font-medium hover:text-brand">
                      {a.title || "(no headline)"}
                    </Link>
                    <p className="mt-0.5 text-sm text-red-700">“{a.reviewNote}” — {a.reviewedBy}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <h2 className="mb-3 font-bold">Recently updated</h2>
            {recent.length === 0 ? (
              <p className="text-sm text-gray-500">
                No news yet. <Link href="/admin/articles/new" className="font-semibold text-brand">Write the first one →</Link>
              </p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {recent.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                    <Link href={`/admin/articles/${a.id}`} className="min-w-0 truncate font-medium hover:text-brand">
                      {a.title || "(no headline)"}
                    </Link>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {can(user.role, "epaper.manage") && (
          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-bold">
              <Newspaper className="h-4 w-4 text-brand" /> E-paper editions
            </h2>
            {epapers.length === 0 ? (
              <p className="text-sm text-gray-500">No e-paper uploaded yet.</p>
            ) : (
              <ul className="space-y-3">
                {epapers.slice(0, 6).map((e) => (
                  <li key={e.id} className="flex items-center gap-3">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded border bg-gray-50">
                      {e.thumbUrl && <img src={e.thumbUrl} alt="" className="h-full w-full object-cover object-top" />}
                    </div>
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold">{formatEditionDate(e.date)}</p>
                      <p className="truncate text-xs text-gray-500">
                        {e.edition} · {e.status === "published" ? "Live" : e.status === "hidden" ? "Hidden" : "Upload incomplete"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/epaper" className={`${btn.ghost} mt-4 w-full`}>
              Manage e-paper
            </Link>
          </Card>
        )}
      </div>
    </>
  );
}
