"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Eye, EyeOff, FileUp, Loader2, Pencil, Trash2, UploadCloud } from "lucide-react";
import { api, compressImage, uploadBlob } from "@/lib/client-api";
import { formatBytes, formatDateEn, formatEditionDateEn, todayYmd } from "@/lib/format";
import { loadPdfjs } from "@/lib/pdf-client";
import type { Epaper } from "@/lib/types";
import { Alert, btn, Card, Field, inputCls, PageHeader } from "./ui";

async function inspectPdf(file: File): Promise<{ pages: number; thumb: Blob | null }> {
  const pdfjs = await loadPdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  const doc = await task.promise;
  let thumb: Blob | null = null;
  try {
    const page = await doc.getPage(1);
    const vp1 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: 800 / vp1.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(vp.width);
    canvas.height = Math.floor(vp.height);
    await page.render({ canvas, viewport: vp }).promise;
    const png = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    thumb = png ? await compressImage(png, 900) : null;
  } catch {
    thumb = null;
  }
  const pages = doc.numPages;
  await task.destroy();
  return { pages, thumb };
}

async function putChunk(url: string, body: Blob) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body });
    if (res.ok) return;
    const data = await res.json().catch(() => ({}));
    if (attempt >= 2 || res.status < 500) throw new Error(data.error ?? `Upload failed (${res.status})`);
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
}

export default function EpaperManager({ epapers }: { epapers: Epaper[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [date, setDate] = useState(todayYmd());
  const [edition, setEdition] = useState("ମୁଖ୍ୟ ସଂସ୍କରଣ");
  const [title, setTitle] = useState("");
  const [publishNow, setPublishNow] = useState(true);
  const [stage, setStage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const [rowBusy, setRowBusy] = useState<string | null>(null);

  const choose = (f: File | undefined | null) => {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setMsg({ kind: "error", text: "Please choose a PDF file." });
      return;
    }
    setMsg(null);
    setFile(f);
  };

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return setMsg({ kind: "error", text: "Choose the e-paper PDF first." });
    setMsg(null);
    setProgress(0);
    try {
      setStage("Reading PDF and making the cover picture…");
      const { pages, thumb } = await inspectPdf(file);
      const thumbUrl = thumb ? await uploadBlob(thumb) : "";

      setStage("Uploading PDF…");
      const { id, chunkCount, chunkSize } = await api<{ id: string; chunkCount: number; chunkSize: number }>("/api/admin/epapers", "POST", {
        date,
        edition,
        title,
        pages,
        size: file.size,
        thumbUrl,
      });
      let done = 0;
      let next = 0;
      const worker = async () => {
        while (next < chunkCount) {
          const n = next++;
          await putChunk(`/api/admin/epapers/${id}/chunks/${n}`, file.slice(n * chunkSize, Math.min(file.size, (n + 1) * chunkSize)));
          done++;
          setProgress(done / chunkCount);
        }
      };
      await Promise.all(Array.from({ length: Math.min(3, chunkCount) }, worker));

      setStage("Finishing…");
      await api(`/api/admin/epapers/${id}`, "PATCH", { status: publishNow ? "published" : "hidden" });
      setMsg({ kind: "success", text: `Uploaded ${formatEditionDateEn(date)} – ${pages} pages. ${publishNow ? "It is live on the website now." : "It is hidden until you publish it."}` });
      setFile(null);
      setTitle("");
      router.refresh();
    } catch (err) {
      setMsg({ kind: "error", text: (err as Error).message });
      router.refresh();
    } finally {
      setStage(null);
    }
  };

  const act = async (ep: Epaper, kind: "toggle" | "delete" | "edit") => {
    try {
      if (kind === "delete") {
        if (!window.confirm(`Delete the e-paper of ${formatEditionDateEn(ep.date)} (${ep.edition})? This cannot be undone.`)) return;
        setRowBusy(ep.id);
        await api(`/api/admin/epapers/${ep.id}`, "DELETE");
      } else if (kind === "toggle") {
        setRowBusy(ep.id);
        await api(`/api/admin/epapers/${ep.id}`, "PATCH", { status: ep.status === "published" ? "hidden" : "published" });
      } else {
        const newDate = window.prompt("Edition date (YYYY-MM-DD)", ep.date);
        if (newDate === null) return;
        const newEdition = window.prompt("Edition name", ep.edition);
        if (newEdition === null) return;
        setRowBusy(ep.id);
        await api(`/api/admin/epapers/${ep.id}`, "PATCH", { date: newDate.trim(), edition: newEdition });
      }
      router.refresh();
    } catch (err) {
      window.alert((err as Error).message);
    } finally {
      setRowBusy(null);
    }
  };

  const uploading = stage !== null;

  return (
    <>
      <PageHeader title="E-Paper" sub="Upload the daily newspaper PDF. Readers can open it on the website and zoom in to read." />

      <Card className="mb-8">
        <form onSubmit={upload} className="grid gap-5 md:grid-cols-[1fr_280px]">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              choose(e.dataTransfer.files?.[0]);
            }}
            onClick={() => !uploading && fileRef.current?.click()}
            className={`flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition ${
              drag ? "border-brand bg-brand-soft" : "border-gray-300 hover:border-brand hover:bg-gray-50"
            }`}
          >
            {file ? (
              <>
                <FileUp className="h-10 w-10 text-brand" />
                <p className="font-semibold">{file.name}</p>
                <p className="text-sm text-gray-500">{formatBytes(file.size)} · click to change</p>
              </>
            ) : (
              <>
                <UploadCloud className="h-10 w-10 text-gray-400" />
                <p className="font-semibold">Drop the e-paper PDF here</p>
                <p className="text-sm text-gray-500">or click to choose a file (up to 300 MB)</p>
              </>
            )}
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => choose(e.target.files?.[0])} />
          </div>

          <div className="space-y-4">
            <Field label="Edition date">
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} disabled={uploading} />
            </Field>
            <Field label="Edition name" hint="e.g. ମୁଖ୍ୟ ସଂସ୍କରଣ, ଭୁବନେଶ୍ୱର, ସମ୍ବଲପୁର">
              <input required value={edition} onChange={(e) => setEdition(e.target.value)} className={inputCls} disabled={uploading} />
            </Field>
            <Field label="Note (optional)" hint="e.g. Special supplement">
              <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} disabled={uploading} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} className="h-4 w-4 accent-brand" disabled={uploading} />
              Publish on the website right away
            </label>
            <button className={`${btn.primary} w-full py-2.5`} disabled={uploading || !file}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              {uploading ? "Uploading…" : "Upload e-paper"}
            </button>
          </div>
        </form>

        {uploading && (
          <div className="mt-5">
            <div className="mb-1 flex justify-between text-sm">
              <span>{stage}</span>
              <span className="font-semibold">{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="mt-2 text-xs text-gray-500">Keep this page open until the upload finishes.</p>
          </div>
        )}
        {msg && (
          <div className="mt-5">
            <Alert kind={msg.kind}>{msg.text}</Alert>
          </div>
        )}
      </Card>

      <h2 className="mb-3 text-lg font-bold">All editions ({epapers.length})</h2>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {epapers.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">No e-paper uploaded yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {epapers.map((ep) => (
              <li key={ep.id} className="flex flex-wrap items-center gap-4 p-3">
                <div className="h-20 w-15 shrink-0 overflow-hidden rounded border border-gray-200 bg-gray-50">
                  {ep.thumbUrl && <img src={ep.thumbUrl} alt="" className="h-full w-full object-cover object-top" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    <span suppressHydrationWarning>{formatEditionDateEn(ep.date)}</span> <span className="font-normal text-gray-500">· {ep.edition}</span>
                  </p>
                  <p className="text-xs text-gray-500">
                    {ep.pages} pages · {formatBytes(ep.size)} · by {ep.uploadedByName} on <span suppressHydrationWarning>{formatDateEn(ep.createdAt, true)}</span>
                    {ep.title && ` · ${ep.title}`}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    ep.status === "published" ? "bg-emerald-100 text-emerald-800" : ep.status === "hidden" ? "bg-gray-100 text-gray-700" : "bg-red-100 text-red-700"
                  }`}
                >
                  {ep.status === "published" ? "Live" : ep.status === "hidden" ? "Hidden" : "Upload incomplete"}
                </span>
                <div className="flex gap-1">
                  {rowBusy === ep.id && <Loader2 className="m-2 h-4 w-4 animate-spin text-gray-400" />}
                  {ep.status !== "uploading" && (
                    <>
                      <a href={`/epaper/${ep.id}`} target="_blank" className={`${btn.ghost} px-2.5`} title="Open">
                        <Eye className="h-4 w-4" />
                      </a>
                      <button onClick={() => act(ep, "toggle")} className={`${btn.ghost} px-2.5`} title={ep.status === "published" ? "Hide from website" : "Publish"} disabled={!!rowBusy}>
                        {ep.status === "published" ? <EyeOff className="h-4 w-4" /> : <span className="text-xs">Publish</span>}
                      </button>
                      <button onClick={() => act(ep, "edit")} className={`${btn.ghost} px-2.5`} title="Edit date / edition" disabled={!!rowBusy}>
                        <Pencil className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <button onClick={() => act(ep, "delete")} className={`${btn.danger} px-2.5`} title="Delete" disabled={!!rowBusy}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
