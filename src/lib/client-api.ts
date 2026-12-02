"use client";

/** fetch() wrapper for our JSON API that throws the server's error message. */
export async function api<T = { ok: true }>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

const MAX_SIDE = 1800;

/** Shrinks a photo in the browser (max 1800px, JPEG) so uploads are fast and small. */
export async function compressImage(file: File | Blob, maxSide = MAX_SIDE): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error("This file is not a supported photo.");
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  for (const q of [0.85, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (blob && blob.size < 3.8 * 1024 * 1024) return blob;
  }
  throw new Error("Photo is too large even after compression.");
}

export async function uploadBlob(blob: Blob): Promise<string> {
  const res = await fetch("/api/admin/media", { method: "POST", headers: { "Content-Type": blob.type }, body: blob });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Upload failed");
  return data.url as string;
}

export async function uploadImage(file: File): Promise<string> {
  return uploadBlob(await compressImage(file));
}
