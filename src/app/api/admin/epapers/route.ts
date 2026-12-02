import { NextResponse } from "next/server";
import { handle, HttpError, readJson, requireApiUser } from "@/lib/auth";
import { saveEpaper } from "@/lib/db";
import { newId } from "@/lib/ids";
import { cleanText } from "@/lib/sanitize";
import type { Epaper } from "@/lib/types";

import { EPAPER_CHUNK_SIZE as CHUNK_SIZE, EPAPER_MAX_CHUNKS as MAX_CHUNKS } from "@/lib/constants";

/** Starts an e-paper upload. The PDF bytes are then sent in chunks, then the edition is finalised with PATCH. */
export const POST = handle(async (req: Request) => {
  const user = await requireApiUser(req, "epaper.manage");
  const b = await readJson<{ date?: string; edition?: string; title?: string; pages?: number; size?: number; thumbUrl?: string }>(req);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date ?? "")) throw new HttpError(400, "Choose the edition date.");
  const size = Number(b.size);
  if (!Number.isFinite(size) || size <= 0) throw new HttpError(400, "Choose a PDF file.");
  const chunkCount = Math.ceil(size / CHUNK_SIZE);
  if (chunkCount > MAX_CHUNKS) throw new HttpError(413, "PDF is too large (max 300 MB).");
  const ep: Epaper = {
    id: newId(),
    date: b.date!,
    edition: cleanText(b.edition, 80) || "ମୁଖ୍ୟ ସଂସ୍କରଣ",
    title: cleanText(b.title, 150),
    pages: Math.max(1, Math.floor(Number(b.pages) || 1)),
    size,
    chunkCount,
    thumbUrl: typeof b.thumbUrl === "string" && b.thumbUrl.startsWith("/api/media/") ? b.thumbUrl : "",
    status: "uploading",
    uploadedBy: user.id,
    uploadedByName: user.name,
    createdAt: new Date().toISOString(),
  };
  await saveEpaper(ep);
  return NextResponse.json({ id: ep.id, chunkCount, chunkSize: CHUNK_SIZE });
});
