import { getMedia } from "@/lib/db";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!/^[a-z0-9/_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(key) || key.includes("..")) return new Response("Not found", { status: 404 });
  const data = await getMedia(key);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": TYPES[key.split(".").pop()!.toLowerCase()],
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
