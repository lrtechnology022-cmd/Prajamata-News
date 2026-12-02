"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { uploadImage } from "@/lib/client-api";
import type { Photo } from "@/lib/types";
import { inputCls } from "./ui";

export function CoverPicker({ value, onChange }: { value: Photo | null; onChange: (p: Photo | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    try {
      onChange({ url: await uploadImage(f), caption: value?.caption ?? "" });
    } catch (err) {
      window.alert((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {value ? (
        <div className="group relative overflow-hidden rounded-lg">
          <img src={value.url} alt="" className="aspect-[16/10] w-full object-cover" />
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition group-hover:opacity-100">
            <button type="button" onClick={() => ref.current?.click()} className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold">
              Change
            </button>
            <button type="button" onClick={() => onChange(null)} className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 text-sm text-gray-500 hover:border-brand hover:text-brand"
        >
          {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
          {busy ? "Uploading…" : "Add main photo"}
        </button>
      )}
      {value && (
        <input
          className={`${inputCls} mt-2`}
          placeholder="Photo caption (optional)"
          value={value.caption ?? ""}
          onChange={(e) => onChange({ ...value, caption: e.target.value })}
        />
      )}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={pick} />
    </div>
  );
}

export function GalleryPicker({ value, onChange }: { value: Photo[]; onChange: (p: Photo[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    setBusy(files.length);
    const added: Photo[] = [];
    for (const f of files) {
      try {
        added.push({ url: await uploadImage(f), caption: "" });
      } catch (err) {
        window.alert(`${f.name}: ${(err as Error).message}`);
      }
      setBusy((n) => n - 1);
    }
    onChange([...value, ...added]);
  };

  const move = (i: number, d: number) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {value.map((p, i) => (
          <div key={p.url + i} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <div className="relative">
              <img src={p.url} alt="" className="aspect-[4/3] w-full object-cover" />
              <div className="absolute right-1 top-1 flex gap-1">
                <button type="button" onClick={() => move(i, -1)} className="rounded bg-white/90 px-1.5 text-xs" aria-label="Move left">
                  ←
                </button>
                <button type="button" onClick={() => move(i, 1)} className="rounded bg-white/90 px-1.5 text-xs" aria-label="Move right">
                  →
                </button>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, k) => k !== i))}
                  className="rounded bg-red-600 p-1 text-white"
                  aria-label="Remove photo"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
            <input
              className="w-full border-t border-gray-100 px-2 py-1.5 text-xs outline-none"
              placeholder="Caption"
              value={p.caption ?? ""}
              onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, caption: e.target.value } : x)))}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-xs text-gray-500 hover:border-brand hover:text-brand"
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          {busy ? `Uploading ${busy}…` : "Add photos"}
        </button>
      </div>
      <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={pick} />
    </div>
  );
}
