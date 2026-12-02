import type { Metadata } from "next";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { requirePageUser } from "@/lib/auth";
import { listCategories } from "@/lib/db";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: "Write news" };

export default async function NewArticlePage() {
  const user = await requirePageUser();
  return <ArticleEditor article={null} categories={await listCategories()} canPublish={can(user.role, "article.publish")} canDelete={false} />;
}
