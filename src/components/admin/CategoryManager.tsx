"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { api } from "@/lib/client-api";
import { slugify } from "@/lib/format";
import type { Category } from "@/lib/types";
import { Alert, btn, inputCls, PageHeader } from "./ui";

type Row = Partial<Category> & { key: string; count: number };

export default function CategoryManager({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(categories.map((c) => ({ ...c, key: c.id, count: counts[c.id] ?? 0 })));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const set = (i: number, patch: Partial<Row>) => setRows(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    setRows(next);
  };

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api("/api/admin/categories", "PUT", {
        categories: rows.map((r) => ({ id: r.id, name: r.name, nameEn: r.nameEn, slug: r.slug || slugify(r.nameEn ?? "") })),
      });
      setMsg({ kind: "success", text: "Categories saved. The website menu is updated." });
      router.refresh();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Categories" sub="Sections shown in the website menu, in this order.">
        <button className={btn.ghost} onClick={() => setRows([...rows, { key: `new-${Date.now()}`, name: "", nameEn: "", slug: "", count: 0 }])}>
          <Plus className="h-4 w-4" /> Add category
        </button>
        <button className={btn.primary} onClick={save} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </button>
      </PageHeader>
      {msg && (
        <div className="mb-4">
          <Alert kind={msg.kind}>{msg.text}</Alert>
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="hidden grid-cols-[60px_1fr_1fr_1fr_120px] gap-3 border-b border-gray-100 bg-gray-50 px-4 py-2 text-xs font-semibold uppercase text-gray-500 md:grid">
          <span>Order</span>
          <span>Odia name</span>
          <span>English name</span>
          <span>Link (/category/…)</span>
          <span />
        </div>
        {rows.map((r, i) => (
          <div key={r.key} className="grid items-center gap-3 border-b border-gray-100 px-4 py-3 md:grid-cols-[60px_1fr_1fr_1fr_120px]">
            <div className="flex gap-1">
              <button className="rounded p-1 hover:bg-gray-100" onClick={() => move(i, -1)} aria-label="Move up">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button className="rounded p-1 hover:bg-gray-100" onClick={() => move(i, 1)} aria-label="Move down">
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
            <input className={inputCls} placeholder="ଓଡ଼ିଶା" value={r.name ?? ""} onChange={(e) => set(i, { name: e.target.value })} />
            <input
              className={inputCls}
              placeholder="Odisha"
              value={r.nameEn ?? ""}
              onChange={(e) => set(i, { nameEn: e.target.value, ...(r.id ? {} : { slug: slugify(e.target.value) }) })}
            />
            <input className={inputCls} placeholder="odisha" value={r.slug ?? ""} onChange={(e) => set(i, { slug: slugify(e.target.value) })} />
            <div className="flex items-center justify-end gap-2 text-xs text-gray-500">
              {r.count} news
              <button
                className="rounded p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-30"
                disabled={r.count > 0}
                title={r.count > 0 ? "Move or delete its news first" : "Remove"}
                onClick={() => setRows(rows.filter((_, k) => k !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
