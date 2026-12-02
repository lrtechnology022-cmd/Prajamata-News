import { NextResponse } from "next/server";
import { handle, HttpError, requireApiUser } from "@/lib/auth";
import { getEpaper, setEpaperChunk } from "@/lib/db";
import { EPAPER_CHUNK_SIZE as CHUNK_SIZE } from "@/lib/constants";

export const PUT = handle(async (req: Request, { params }: { params: Promise<{ id: string; n: string }> }) => {
  await requireApiUser(req, "epaper.manage");
  const { id, n } = await params;
  const ep = await getEpaper(id);
  if (!ep) throw new HttpError(404, "E-paper not found.");
  if (ep.status !== "uploading") throw new HttpError(409, "This edition is already uploaded.");
  const idx = Number(n);
  if (!Number.isInteger(idx) || idx < 0 || idx >= ep.chunkCount) throw new HttpError(400, "Bad chunk number.");
  const data = await req.arrayBuffer();
  const expected = idx === ep.chunkCount - 1 ? ep.size - CHUNK_SIZE * idx : CHUNK_SIZE;
  if (data.byteLength !== expected) throw new HttpError(400, "Chunk size mismatch. Please retry the upload.");
  if (idx === 0 && new TextDecoder().decode(new Uint8Array(data, 0, 5)) !== "%PDF-") throw new HttpError(415, "This file is not a PDF.");
  await setEpaperChunk(id, idx, data);
  return NextResponse.json({ ok: true });
});
