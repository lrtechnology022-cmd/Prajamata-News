import { NextResponse } from "next/server";
import { handle, HttpError, requireApiUser } from "@/lib/auth";
import { saveMedia } from "@/lib/db";
import { newId } from "@/lib/ids";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
const MAX = 4 * 1024 * 1024;

/** Upload one photo. Body: the raw image bytes; Content-Type: image/jpeg|png|webp|gif. */
export const POST = handle(async (req: Request) => {
  await requireApiUser(req);
  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim();
  const ext = EXT[type];
  if (!ext) throw new HttpError(415, "Only JPG, PNG, WEBP or GIF photos can be uploaded.");
  const data = await req.arrayBuffer();
  if (data.byteLength === 0) throw new HttpError(400, "Empty file.");
  if (data.byteLength > MAX) throw new HttpError(413, "Photo is too large (max 4 MB).");
  const month = new Date().toISOString().slice(0, 7).replace("-", "/");
  const key = `${month}/${newId(14)}.${ext}`;
  await saveMedia(key, data);
  return NextResponse.json({ url: `/api/media/${key}` });
});
