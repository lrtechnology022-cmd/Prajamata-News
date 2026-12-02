import { NextResponse } from "next/server";
import { handle, HttpError, readJson, requireApiUser } from "@/lib/auth";
import { listArticles, saveCategories } from "@/lib/db";
import { slugify } from "@/lib/format";
import { cleanText } from "@/lib/sanitize";
import type { Category } from "@/lib/types";

/** Replaces the whole category list (order = array order). */
export const PUT = handle(async (req: Request) => {
  await requireApiUser(req, "category.manage");
  const { categories } = await readJson<{ categories?: Partial<Category>[] }>(req);
  if (!Array.isArray(categories) || categories.length === 0) throw new HttpError(400, "Keep at least one category.");
  const seen = new Set<string>();
  const clean: Category[] = categories.map((c, i) => {
    const name = cleanText(c.name, 60);
    const nameEn = cleanText(c.nameEn, 60);
    const slug = slugify(c.slug || nameEn);
    if (!name || !nameEn || !slug) throw new HttpError(400, "Every category needs an Odia name and an English name.");
    if (seen.has(slug)) throw new HttpError(400, `Two categories have the same link name "${slug}".`);
    seen.add(slug);
    return { id: c.id || slug, slug, name, nameEn, order: i };
  });
  const ids = new Set(clean.map((c) => c.id));
  const orphan = (await listArticles()).find((a) => a.categoryId && !ids.has(a.categoryId));
  if (orphan) throw new HttpError(409, `A category still has news in it (e.g. "${orphan.title}"). Move that news first.`);
  await saveCategories(clean);
  return NextResponse.json({ ok: true });
});
