import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { Alert } from "@/components/admin/ui";
import { canDelete, canEdit } from "@/lib/articles";
import { requirePageUser } from "@/lib/auth";
import { getArticle, listCategories } from "@/lib/db";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: "Edit news" };

export default async function EditArticlePage({ params }: PageProps<"/admin/articles/[id]">) {
  const user = await requirePageUser();
  const article = await getArticle((await params).id);
  if (!article) notFound();
  if (!canEdit(article, user)) {
    return (
      <Alert kind="info">
        {article.authorId === user.id && article.status === "published" ? (
          <>
            This news is already published. Ask a publisher if it needs changes.{" "}
            <Link href={`/news/${article.id}`} className="font-semibold underline">
              View it
            </Link>
          </>
        ) : (
          "You don't have permission to edit this news."
        )}
      </Alert>
    );
  }
  return (
    <ArticleEditor
      article={article}
      categories={await listCategories()}
      canPublish={can(user.role, "article.publish")}
      canDelete={canDelete(article, user)}
    />
  );
}
