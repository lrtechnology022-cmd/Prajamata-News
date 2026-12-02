"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  PanelLeft,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { fetchEpaperBytes, loadPdfjs } from "@/lib/pdf-client";

interface Props {
  id: string;
  chunkCount: number;
  size: number;
  title: string;
  fileName: string;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 5;
const STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5];
const MAX_CANVAS_PIXELS = 16_000_000;
const clamp = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

export default function EpaperViewer({ id, chunkCount, size, title, fileName }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTask = useRef<RenderTask | null>(null);
  const pendingScroll = useRef<{ left: number; top: number } | null>(null);

  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [page, setPage] = useState(1);
  const [editingPage, setEditingPage] = useState<string | null>(null);
  const [base, setBase] = useState<{ w: number; h: number } | null>(null); // page size at scale 1
  const [zoom, setZoom] = useState(1); // 1 = fit width
  const zoomRef = useRef(1);
  const [boxWidth, setBoxWidth] = useState(0);
  const [renderedKey, setRenderedKey] = useState("");
  const [thumbs, setThumbs] = useState(false);
  const [full, setFull] = useState(false);

  const numPages = doc?.numPages ?? 0;

  /* ---------- load the PDF ---------- */
  useEffect(() => {
    const ctrl = new AbortController();
    let task: { destroy: () => Promise<void> } | null = null;
    let url = "";
    (async () => {
      try {
        const [pdfjs, bytes] = await Promise.all([loadPdfjs(), fetchEpaperBytes(id, chunkCount, size, setProgress, ctrl.signal)]);
        if (ctrl.signal.aborted) return;
        url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
        setDownloadUrl(url);
        const loadingTask = pdfjs.getDocument({ data: bytes });
        task = loadingTask;
        const loaded = await loadingTask.promise;
        if (ctrl.signal.aborted) return;
        const initial = Number(new URLSearchParams(window.location.search).get("page")) || 1;
        const p = Math.min(Math.max(1, initial), loaded.numPages);
        setPage(p);
        setThumbs(window.innerWidth >= 1024);
        setDoc(loaded);
      } catch (e) {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : "Could not load the e-paper.");
      }
    })();
    return () => {
      ctrl.abort();
      task?.destroy();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, chunkCount, size]);

  /* ---------- measure the viewing area ---------- */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [doc]);

  /* ---------- page size ---------- */
  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    doc.getPage(page).then((p) => {
      if (cancelled) return;
      const vp = p.getViewport({ scale: 1 });
      setBase({ w: vp.width, h: vp.height });
    });
    const url = new URL(window.location.href);
    url.searchParams.set("page", String(page));
    window.history.replaceState(null, "", url);
    return () => {
      cancelled = true;
    };
  }, [doc, page]);

  const fitWidth = Math.max(200, Math.min(boxWidth - 24, 1400));
  const cssW = base ? fitWidth * zoom : 0;
  const cssH = base ? (cssW * base.h) / base.w : 0;
  const rendering = renderedKey !== `${page}:${cssW}`;

  /* ---------- sharp render (debounced while zooming) ---------- */
  useEffect(() => {
    if (!doc || !base || !cssW) return;
    let cancelled = false;
    const key = `${page}:${cssW}`;
    const t = setTimeout(async () => {
      const p = await doc.getPage(page);
      if (cancelled) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      let scale = (cssW / base.w) * dpr;
      const pixels = base.w * base.h * scale * scale;
      if (pixels > MAX_CANVAS_PIXELS) scale *= Math.sqrt(MAX_CANVAS_PIXELS / pixels);
      const vp = p.getViewport({ scale });
      const off = document.createElement("canvas");
      off.width = Math.floor(vp.width);
      off.height = Math.floor(vp.height);
      renderTask.current?.cancel();
      const task = p.render({ canvas: off, viewport: vp });
      renderTask.current = task;
      try {
        await task.promise;
      } catch {
        return; // cancelled by a newer render
      }
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = off.width;
      canvas.height = off.height;
      canvas.getContext("2d")!.drawImage(off, 0, 0);
      setRenderedKey(key);
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [doc, page, base, cssW]);

  /* ---------- zoom keeping a focal point still ---------- */
  const zoomTo = useCallback((next: number, focal?: { x: number; y: number }) => {
    const el = scrollRef.current;
    const z = clamp(next);
    const old = zoomRef.current;
    if (!el || z === old) return;
    const fx = focal?.x ?? el.clientWidth / 2;
    const fy = focal?.y ?? el.clientHeight / 2;
    const ratio = z / old;
    pendingScroll.current = {
      left: (el.scrollLeft + fx) * ratio - fx,
      top: (el.scrollTop + fy) * ratio - fy,
    };
    zoomRef.current = z;
    setZoom(z);
  }, []);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && pendingScroll.current) {
      el.scrollLeft = pendingScroll.current.left;
      el.scrollTop = pendingScroll.current.top;
      pendingScroll.current = null;
    }
  }, [zoom]);

  const stepZoom = (dir: 1 | -1) => {
    const z = zoomRef.current;
    const target = dir > 0 ? STEPS.find((s) => s > z + 0.01) ?? MAX_ZOOM : [...STEPS].reverse().find((s) => s < z - 0.01) ?? MIN_ZOOM;
    zoomTo(target);
  };

  const goTo = useCallback(
    (p: number) => {
      if (!numPages) return;
      const n = Math.min(Math.max(1, p), numPages);
      setPage(n);
      scrollRef.current?.scrollTo({ top: 0, left: 0 });
    },
    [numPages],
  );

  /* ---------- wheel / pinch / drag / swipe ---------- */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !doc) return;
    const rel = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      return { x: x - r.left, y: y - r.top };
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomTo(zoomRef.current * Math.exp(-e.deltaY * 0.0025), rel(e.clientX, e.clientY));
    };

    let pinch: { dist: number; zoom: number } | null = null;
    let swipe: { x: number; y: number; t: number } | null = null;
    let lastTap = 0;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinch = { dist: dist(e.touches), zoom: zoomRef.current };
        swipe = null;
      } else if (e.touches.length === 1) {
        swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (pinch && e.touches.length === 2) {
        e.preventDefault();
        const mid = rel((e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
        zoomTo(pinch.zoom * (dist(e.touches) / pinch.dist), mid);
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
      if (!swipe || e.changedTouches.length !== 1) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - swipe.x;
      const dy = t.clientY - swipe.y;
      const quick = Date.now() - swipe.t < 500;
      // double tap to zoom
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && quick) {
        const now = Date.now();
        if (now - lastTap < 300) {
          zoomTo(zoomRef.current > 1.2 ? 1 : 2.5, rel(t.clientX, t.clientY));
          lastTap = 0;
        } else lastTap = now;
      }
      // swipe to change page when not zoomed in
      if (zoomRef.current <= 1.05 && quick && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        setPage((p) => Math.min(Math.max(1, p + (dx < 0 ? 1 : -1)), doc.numPages));
      }
      swipe = null;
    };

    let drag: { x: number; y: number; left: number; top: number } | null = null;
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
      el.style.cursor = "grabbing";
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!drag) return;
      el.scrollLeft = drag.left - (e.clientX - drag.x);
      el.scrollTop = drag.top - (e.clientY - drag.y);
    };
    const onMouseUp = () => {
      drag = null;
      el.style.cursor = "";
    };
    const onDblClick = (e: MouseEvent) => zoomTo(zoomRef.current > 1.2 ? 1 : 2.5, rel(e.clientX, e.clientY));

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("mousedown", onMouseDown);
    el.addEventListener("dblclick", onDblClick);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("mousedown", onMouseDown);
      el.removeEventListener("dblclick", onDblClick);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [doc, zoomTo]);

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === "PageDown") goTo(page + 1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") goTo(page - 1);
      else if (e.key === "+" || e.key === "=") stepZoom(1);
      else if (e.key === "-") stepZoom(-1);
      else if (e.key === "0") zoomTo(1);
      else if (e.key === "Escape" && full) setFull(false);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /* ---------- full screen ---------- */
  useEffect(() => {
    document.body.style.overflow = full ? "hidden" : "";
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.body.style.overflow = "";
    };
  }, [full]);

  const toggleFull = async () => {
    if (full) {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      setFull(false);
    } else {
      setFull(true);
      await rootRef.current?.requestFullscreen?.().catch(() => {});
    }
  };

  /* ---------- UI ---------- */
  const btn = "flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-white/85 transition hover:bg-white/15 hover:text-white disabled:opacity-30";

  return (
    <div
      ref={rootRef}
      className={`flex flex-col overflow-hidden bg-[#2b2d31] ${full ? "fixed inset-0 z-[60]" : "h-[calc(100dvh-7rem)] min-h-[520px] rounded-xl shadow-2xl"}`}
    >
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-black/30 bg-ink px-2 py-1.5 text-sm text-white">
        {!full && (
          <Link href="/epaper" className={btn} aria-label="All editions">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        )}
        <button className={`${btn} hidden sm:flex`} onClick={() => setThumbs((v) => !v)} aria-label="Page list" disabled={!doc}>
          <PanelLeft className="h-4 w-4" />
        </button>
        <span className="hidden max-w-[28ch] truncate px-2 font-semibold md:inline">{title}</span>

        <div className="mx-auto flex items-center gap-1">
          <button className={btn} onClick={() => goTo(page - 1)} disabled={!doc || page <= 1} aria-label="Previous page">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              goTo(Number(editingPage) || page);
              setEditingPage(null);
            }}
            className="flex items-center gap-1 text-white/80"
          >
            <input
              value={editingPage ?? String(page)}
              onChange={(e) => setEditingPage(e.target.value.replace(/\D/g, ""))}
              onBlur={() => {
                if (editingPage !== null) goTo(Number(editingPage) || page);
                setEditingPage(null);
              }}
              className="w-10 rounded bg-white/10 py-1 text-center text-white outline-none focus:bg-white/20"
              aria-label="Page number"
              inputMode="numeric"
              disabled={!doc}
            />
            <span>/ {numPages || "–"}</span>
          </form>
          <button className={btn} onClick={() => goTo(page + 1)} disabled={!doc || page >= numPages} aria-label="Next page">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button className={btn} onClick={() => stepZoom(-1)} disabled={!doc || zoom <= MIN_ZOOM} aria-label="Zoom out">
            <ZoomOut className="h-4 w-4" />
          </button>
          <button className={`${btn} w-14 font-mono text-xs`} onClick={() => zoomTo(1)} disabled={!doc} aria-label="Fit width" title="Fit width">
            {Math.round(zoom * 100)}%
          </button>
          <button className={btn} onClick={() => stepZoom(1)} disabled={!doc || zoom >= MAX_ZOOM} aria-label="Zoom in">
            <ZoomIn className="h-4 w-4" />
          </button>
          <button className={`${btn} hidden sm:flex`} onClick={() => zoomTo(1)} disabled={!doc} aria-label="Reset zoom" title="Fit width">
            <RotateCcw className="h-4 w-4" />
          </button>
          <button className={btn} onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"}>
            {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          {downloadUrl && (
            <a href={downloadUrl} download={fileName} className={btn} aria-label="Download PDF" title="Download PDF">
              <Download className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {doc && thumbs && (
          <div className="w-36 shrink-0 overflow-y-auto border-r border-black/30 bg-[#232428] p-3">
            {Array.from({ length: numPages }, (_, i) => (
              <Thumb key={i} doc={doc} n={i + 1} active={page === i + 1} onClick={() => goTo(i + 1)} />
            ))}
          </div>
        )}

        <div
          ref={scrollRef}
          className="relative min-w-0 flex-1 cursor-grab select-none overflow-auto"
          style={{ touchAction: "pan-x pan-y" }}
        >
          {!doc && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white/80">
              <Loader2 className="h-10 w-10 animate-spin text-brand" />
              <p>ଇ-ପେପର ଲୋଡ୍ ହେଉଛି… {Math.round(progress * 100)}%</p>
              <div className="h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-brand transition-all" style={{ width: `${progress * 100}%` }} />
              </div>
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white/80">
              <p className="text-lg font-semibold">ଇ-ପେପର ଖୋଲିପାରିଲା ନାହିଁ</p>
              <p className="text-sm text-white/50">{error}</p>
              <button onClick={() => window.location.reload()} className="rounded-full bg-brand px-5 py-2 font-semibold text-white">
                ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ
              </button>
            </div>
          )}
          {doc && base && (
            <div className="flex min-h-full min-w-full p-3" style={{ width: cssW + 24 }}>
              <div className="relative m-auto bg-white shadow-2xl" style={{ width: cssW, height: cssH }}>
                <canvas ref={canvasRef} className="block h-full w-full" />
                {rendering && (
                  <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-ink/70 p-1.5">
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="hidden bg-ink px-3 py-1 text-center text-[11px] text-white/45 md:block">
        Ctrl + ମାଉସ୍ ହ୍ୱିଲ୍ ବା ଦୁଇଥର କ୍ଲିକ୍ କରି ଜୁମ୍ କରନ୍ତୁ · ଟାଣି ଘୁଞ୍ଚାନ୍ତୁ · ← → ପୃଷ୍ଠା ବଦଳାନ୍ତୁ
      </p>
    </div>
  );
}

function Thumb({ doc, n, active, onClick }: { doc: PDFDocumentProxy; n: number; active: boolean; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(1.4);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let done = false;
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || done) return;
        done = true;
        io.disconnect();
        const p = await doc.getPage(n);
        const vp1 = p.getViewport({ scale: 1 });
        setRatio(vp1.height / vp1.width);
        const vp = p.getViewport({ scale: 220 / vp1.width });
        const c = canvasRef.current;
        if (!c) return;
        c.width = vp.width;
        c.height = vp.height;
        await p.render({ canvas: c, viewport: vp }).promise.catch(() => {});
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [doc, n]);

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <button ref={ref} onClick={onClick} className="mb-3 block w-full text-center">
      <div
        className={`overflow-hidden rounded bg-white transition ${active ? "ring-3 ring-brand" : "opacity-70 hover:opacity-100"}`}
        style={{ aspectRatio: `1 / ${ratio}` }}
      >
        <canvas ref={canvasRef} className="h-full w-full" />
      </div>
      <span className={`mt-1 block text-xs ${active ? "font-bold text-white" : "text-white/60"}`}>{n}</span>
    </button>
  );
}
