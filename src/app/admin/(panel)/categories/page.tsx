import type { Metadata } from "next";
import CategoryManager from "@/components/admin/CategoryManager";
import { requirePageUser } from "@/lib/auth";
import { listArticles, listCategories } from "@/lib/db";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requirePageUser("category.manage");
  const [categories, articles] = await Promise.all([listCategories(), listArticles()]);
  const counts: Record<string, number> = {};
  for (const a of articles) counts[a.categoryId] = (counts[a.categoryId] ?? 0) + 1;
  return <CategoryManager categories={categories} counts={counts} />;
}
