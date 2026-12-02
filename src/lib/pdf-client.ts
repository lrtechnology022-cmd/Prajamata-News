"use client";

import type * as PdfJs from "pdfjs-dist";

let pdfjsPromise: Promise<typeof PdfJs> | null = null;

/** Loads PDF.js in the browser (worker served from /pdf.worker.min.mjs). */
export function loadPdfjs(): Promise<typeof PdfJs> {
  pdfjsPromise ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    return m;
  });
  return pdfjsPromise;
}

/** Downloads an e-paper's PDF pieces in parallel and joins them. */
export async function fetchEpaperBytes(
  id: string,
  chunkCount: number,
  size: number,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  const parts: ArrayBuffer[] = new Array(chunkCount);
  let received = 0;
  let next = 0;
  const worker = async () => {
    while (next < chunkCount) {
      const n = next++;
      let lastErr: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetch(`/api/epaper/${id}/chunk/${n}`, { signal });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          parts[n] = await res.arrayBuffer();
          lastErr = null;
          break;
        } catch (e) {
          lastErr = e;
          if (signal?.aborted) throw e;
        }
      }
      if (lastErr) throw lastErr;
      received += parts[n].byteLength;
      onProgress(Math.min(1, received / size));
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, chunkCount) }, worker));
  const out = new Uint8Array(size);
  let offset = 0;
  for (const p of parts) {
    out.set(new Uint8Array(p), offset);
    offset += p.byteLength;
  }
  return out;
}
