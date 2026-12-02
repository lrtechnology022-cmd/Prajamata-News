import { NextResponse } from "next/server";
import { applyAction, applyInput, type ArticleInput } from "@/lib/articles";
import { handle, readJson, requireApiUser } from "@/lib/auth";
import { saveArticle } from "@/lib/db";
import { newId } from "@/lib/ids";
import type { Article } from "@/lib/types";

export const POST = handle(async (req: Request) => {
  const user = await requireApiUser(req);
  const input = await readJson<ArticleInput>(req);
  const now = new Date().toISOString();
  const blank: Article = {
    id: newId(),
    title: "",
    summary: "",
    content: "",
    categoryId: "",
    tags: [],
    location: "",
    cover: null,
    gallery: [],
    authorId: user.id,
    authorName: user.name,
    status: "draft",
    featured: false,
    breaking: false,
    reviewNote: "",
    reviewedBy: "",
    createdAt: now,
    updatedAt: now,
    publishedAt: null,
  };
  let a = await applyInput(blank, input, user);
  a = applyAction(a, input.action ?? "save", input.note ?? "", user);
  await saveArticle(a);
  return NextResponse.json({ id: a.id, status: a.status });
});
