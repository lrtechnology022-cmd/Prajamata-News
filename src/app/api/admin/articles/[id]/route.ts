import { NextResponse } from "next/server";
import { applyAction, applyInput, canDelete, canEdit, type ArticleInput } from "@/lib/articles";
import { handle, HttpError, readJson, requireApiUser } from "@/lib/auth";
import { deleteArticle, getArticle, saveArticle } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const user = await requireApiUser(req);
  const a = await getArticle((await params).id);
  if (!a) throw new HttpError(404, "News not found.");
  if (!canEdit(a, user)) throw new HttpError(403, "You can't edit this news.");
  const input = await readJson<ArticleInput>(req);
  let next = await applyInput(a, input, user);
  next = applyAction(next, input.action ?? "save", input.note ?? "", user);
  await saveArticle(next);
  return NextResponse.json({ id: next.id, status: next.status });
});

export const DELETE = handle(async (req: Request, { params }: Ctx) => {
  const user = await requireApiUser(req);
  const a = await getArticle((await params).id);
  if (!a) throw new HttpError(404, "News not found.");
  if (!canDelete(a, user)) throw new HttpError(403, "You can't delete this news.");
  await deleteArticle(a.id);
  return NextResponse.json({ ok: true });
});
