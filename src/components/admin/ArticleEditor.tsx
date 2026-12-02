"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, ExternalLink, EyeOff, Loader2, Save, Send, Star, Trash2, Undo2, Zap } from "lucide-react";
import { api } from "@/lib/client-api";
import { formatDateEn } from "@/lib/format";
import type { Article, Category, Photo } from "@/lib/types";
import { CoverPicker, GalleryPicker } from "./PhotoPicker";
import RichEditor from "./RichEditor";
import { Alert, btn, Card, Field, inputCls, StatusBadge } from "./ui";

type Action = "save" | "submit" | "publish" | "unpublish" | "reject";

interface Props {
  article: Article | null;
  categories: Category[];
  canPublish: boolean;
  canDelete: boolean;
}

export default function ArticleEditor({ article, categories, canPublish, canDelete }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(article?.title ?? "");
  const [summary, setSummary] = useState(article?.summary ?? "");
  const [content, setContent] = useState(article?.content ?? "");
  const [categoryId, setCategoryId] = useState(article?.categoryId ?? "");
  const [location, setLocation] = useState(article?.location ?? "");
  const [tags, setTags] = useState((article?.tags ?? []).join(", "));
  const [cover, setCover] = useState<Photo | null>(article?.cover ?? null);
  const [gallery, setGallery] = useState<Photo[]>(article?.gallery ?? []);
  const [featured, setFeatured] = useState(article?.featured ?? false);
  const [breaking, setBreaking] = useState(article?.breaking ?? false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<Action | "delete" | null>(null);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const status = article?.status ?? "draft";
  const mark = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setDirty(true);
  };

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const run = async (action: Action) => {
    let note = "";
    if (action === "reject") {
      const n = window.prompt("What should the writer change? (this note is shown to them)");
      if (n === null) return;
      note = n;
    }
    if (action === "unpublish" && !window.confirm("Take this news off the website?")) return;
    setBusy(action);
    setMsg(null);
    try {
      const body = {
        title,
        summary,
        content,
        categoryId: categoryId || undefined,
        location,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        cover,
        gallery,
        featured,
        breaking,
        action,
        note,
      };
      const res = article
        ? await api<{ id: string; status: string }>(`/api/admin/articles/${article.id}`, "PUT", body)
        : await api<{ id: string; status: string }>("/api/admin/articles", "POST", body);
      setDirty(false);
      const text = {
        save: "Saved.",
        submit: "Sent to the publisher for review.",
        publish: "Published on the website! 🎉",
        unpublish: "Removed from the website (now a draft).",
        reject: "Sent back to the writer.",
      }[action];
      setMsg({ kind: "success", text });
      if (!article) router.replace(`/admin/articles/${res.id}`);
      else router.refresh();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!article || !window.confirm("Delete this news permanently?")) return;
    setBusy("delete");
    try {
      await api(`/api/admin/articles/${article.id}`, "DELETE");
      setDirty(false);
      router.push("/admin/articles");
      router.refresh();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
      setBusy(null);
    }
  };

  const spin = (a: Action) => (busy === a ? <Loader2 className="h-4 w-4 animate-spin" /> : null);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/articles" className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand">
          <ArrowLeft className="h-4 w-4" /> All news
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {article && <StatusBadge status={status} />}
          {dirty && <span className="text-amber-600">Unsaved changes</span>}
          {article?.status === "published" && (
            <a href={`/news/${article.id}`} target="_blank" className="flex items-center gap-1 font-semibold text-brand">
              View live <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {article?.status === "rejected" && article.reviewNote && (
        <div className="mb-4">
          <Alert kind="error">
            <b>Sent back by {article.reviewedBy}:</b> {article.reviewNote}
          </Alert>
        </div>
      )}
      {msg && (
        <div className="mb-4">
          <Alert kind={msg.kind}>{msg.text}</Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-5">
          <textarea
            value={title}
            onChange={(e) => mark(setTitle)(e.target.value.replace(/\n/g, ""))}
            placeholder="Headline (ଶୀର୍ଷକ)"
            rows={2}
            className="headline w-full resize-none rounded-xl border border-gray-300 bg-white px-5 py-4 text-2xl font-bold outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 md:text-3xl"
          />
          <Field label="Short summary" hint="1–2 lines shown under the headline and on news cards.">
            <textarea value={summary} onChange={(e) => mark(setSummary)(e.target.value)} rows={3} className={inputCls} />
          </Field>
          <div>
            <span className="mb-1 block text-sm font-semibold text-gray-700">Full news / blog</span>
            <RichEditor initial={article?.content ?? ""} onChange={mark(setContent)} />
          </div>
          <Card>
            <h3 className="mb-3 font-semibold">Photo gallery</h3>
            <GalleryPicker value={gallery} onChange={mark(setGallery)} />
          </Card>
        </div>

        <div className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <Card>
            <h3 className="mb-3 font-semibold">{canPublish ? "Publish" : "Submit"}</h3>
            <div className="flex flex-col gap-2">
              {canPublish ? (
                <>
                  {status !== "published" ? (
                    <button className={btn.success} disabled={!!busy} onClick={() => run("publish")}>
                      {spin("publish") ?? <CheckCircle2 className="h-4 w-4" />} Publish now
                    </button>
                  ) : (
                    <button className={btn.success} disabled={!!busy} onClick={() => run("save")}>
                      {spin("save") ?? <Save className="h-4 w-4" />} Update live news
                    </button>
                  )}
                  {status !== "published" && (
                    <button className={btn.ghost} disabled={!!busy} onClick={() => run("save")}>
                      {spin("save") ?? <Save className="h-4 w-4" />} Save
                    </button>
                  )}
                  {status === "pending" && (
                    <button className={btn.danger} disabled={!!busy} onClick={() => run("reject")}>
                      {spin("reject") ?? <Undo2 className="h-4 w-4" />} Send back to writer
                    </button>
                  )}
                  {status === "published" && (
                    <button className={btn.ghost} disabled={!!busy} onClick={() => run("unpublish")}>
                      {spin("unpublish") ?? <EyeOff className="h-4 w-4" />} Unpublish
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button className={btn.primary} disabled={!!busy} onClick={() => run("submit")}>
                    {spin("submit") ?? <Send className="h-4 w-4" />} {status === "pending" ? "Save & keep in review" : "Send for review"}
                  </button>
                  <button className={btn.ghost} disabled={!!busy} onClick={() => run("save")}>
                    {spin("save") ?? <Save className="h-4 w-4" />} Save draft
                  </button>
                  <p className="text-xs text-gray-500">A publisher will check your news and publish it.</p>
                </>
              )}
            </div>
            {article && (
              <dl className="mt-4 space-y-1 border-t border-gray-100 pt-3 text-xs text-gray-500">
                <div>Writer: {article.authorName}</div>
                <div suppressHydrationWarning>Created: {formatDateEn(article.createdAt, true)}</div>
                {article.publishedAt && <div suppressHydrationWarning>Published: {formatDateEn(article.publishedAt, true)}</div>}
              </dl>
            )}
          </Card>

          <Card className="space-y-4">
            <Field label="Category">
              <select value={categoryId} onChange={(e) => mark(setCategoryId)(e.target.value)} className={inputCls}>
                <option value="">— choose —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.nameEn})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Place (dateline)" hint="e.g. ଭୁବନେଶ୍ୱର">
              <input value={location} onChange={(e) => mark(setLocation)(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Tags" hint="Separate with commas.">
              <input value={tags} onChange={(e) => mark(setTags)(e.target.value)} className={inputCls} />
            </Field>
            {canPublish && (
              <div className="space-y-2 border-t border-gray-100 pt-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={featured} onChange={(e) => mark(setFeatured)(e.target.checked)} className="h-4 w-4 accent-brand" />
                  <Star className="h-4 w-4 text-amber-500" /> Lead story on home page
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={breaking} onChange={(e) => mark(setBreaking)(e.target.checked)} className="h-4 w-4 accent-brand" />
                  <Zap className="h-4 w-4 text-brand" /> Show in breaking news ticker
                </label>
              </div>
            )}
          </Card>

          <Card>
            <h3 className="mb-3 font-semibold">Main photo</h3>
            <CoverPicker value={cover} onChange={mark(setCover)} />
          </Card>

          {article && canDelete && (
            <button className={`${btn.danger} w-full`} disabled={!!busy} onClick={remove}>
              {busy === "delete" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
