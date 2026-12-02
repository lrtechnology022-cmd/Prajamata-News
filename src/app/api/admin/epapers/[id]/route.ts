import { NextResponse } from "next/server";
import { handle, HttpError, readJson, requireApiUser } from "@/lib/auth";
import { countEpaperChunks, deleteEpaper, getEpaper, saveEpaper } from "@/lib/db";
import { cleanText } from "@/lib/sanitize";
import type { EpaperStatus } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  await requireApiUser(req, "epaper.manage");
  const ep = await getEpaper((await params).id);
  if (!ep) throw new HttpError(404, "E-paper not found.");
  const b = await readJson<{ status?: EpaperStatus; date?: string; edition?: string; title?: string; thumbUrl?: string }>(req);
  const next = { ...ep };
  if (b.date !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) throw new HttpError(400, "Invalid date.");
    next.date = b.date;
  }
  if (b.edition !== undefined) next.edition = cleanText(b.edition, 80) || ep.edition;
  if (b.title !== undefined) next.title = cleanText(b.title, 150);
  if (b.thumbUrl !== undefined && b.thumbUrl.startsWith("/api/media/")) next.thumbUrl = b.thumbUrl;
  if (b.status === "published" || b.status === "hidden") {
    if (ep.status === "uploading" && (await countEpaperChunks(ep.id)) < ep.chunkCount)
      throw new HttpError(409, "The PDF upload is not complete yet.");
    next.status = b.status;
  }
  await saveEpaper(next);
  return NextResponse.json({ ok: true });
});

export const DELETE = handle(async (req: Request, { params }: Ctx) => {
  await requireApiUser(req, "epaper.manage");
  const id = (await params).id;
  if (!(await getEpaper(id))) throw new HttpError(404, "E-paper not found.");
  await deleteEpaper(id);
  return NextResponse.json({ ok: true });
});
