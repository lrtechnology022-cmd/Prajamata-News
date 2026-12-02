import { getCurrentUser } from "@/lib/auth";
import { getEpaper, getEpaperChunk } from "@/lib/db";
import { can } from "@/lib/roles";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const ep = await getEpaper(id);
  const idx = Number(n);
  if (!ep || !Number.isInteger(idx) || idx < 0 || idx >= ep.chunkCount) return new Response("Not found", { status: 404 });
  if (ep.status !== "published") {
    // Unpublished editions can only be previewed by staff who manage e-papers.
    const user = await getCurrentUser();
    if (!user || !can(user.role, "epaper.manage")) return new Response("Not found", { status: 404 });
  }
  const data = await getEpaperChunk(id, idx);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Cache-Control": ep.status === "published" ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}
