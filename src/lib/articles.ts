import "server-only";
import { HttpError } from "./auth";
import { listCategories } from "./db";
import { can } from "./roles";
import { cleanText, sanitizeArticleHtml } from "./sanitize";
import type { Article, ArticleStatus, Photo, User } from "./types";

export type ArticleAction = "save" | "submit" | "publish" | "unpublish" | "reject";

export interface ArticleInput {
  title?: string;
  summary?: string;
  content?: string;
  categoryId?: string;
  tags?: string[];
  location?: string;
  cover?: Photo | null;
  gallery?: Photo[];
  featured?: boolean;
  breaking?: boolean;
  action?: ArticleAction;
  note?: string;
}

const isMediaUrl = (u: unknown): u is string => typeof u === "string" && /^\/api\/media\/[\w/.-]+$/.test(u);

function cleanPhoto(p: unknown): Photo | null {
  if (!p || typeof p !== "object") return null;
  const { url, caption } = p as Photo;
  return isMediaUrl(url) ? { url, caption: cleanText(caption, 200) } : null;
}

export async function applyInput(base: Article, input: ArticleInput, user: User): Promise<Article> {
  const a: Article = { ...base };
  if (input.title !== undefined) a.title = cleanText(input.title, 250);
  if (input.summary !== undefined) a.summary = cleanText(input.summary, 600);
  if (input.content !== undefined) a.content = sanitizeArticleHtml(String(input.content)).slice(0, 400_000);
  if (input.location !== undefined) a.location = cleanText(input.location, 80);
  if (input.tags !== undefined)
    a.tags = (Array.isArray(input.tags) ? input.tags : []).map((t) => cleanText(t, 40)).filter(Boolean).slice(0, 15);
  if (input.cover !== undefined) a.cover = cleanPhoto(input.cover);
  if (input.gallery !== undefined)
    a.gallery = (Array.isArray(input.gallery) ? input.gallery : []).map(cleanPhoto).filter((p): p is Photo => !!p).slice(0, 30);
  if (input.categoryId !== undefined) {
    const cats = await listCategories();
    if (!cats.some((c) => c.id === input.categoryId)) throw new HttpError(400, "Choose a valid category.");
    a.categoryId = input.categoryId;
  }
  if (can(user.role, "article.publish")) {
    if (input.featured !== undefined) a.featured = Boolean(input.featured);
    if (input.breaking !== undefined) a.breaking = Boolean(input.breaking);
  }
  a.updatedAt = new Date().toISOString();
  return a;
}

export function applyAction(a: Article, action: ArticleAction, note: string, user: User): Article {
  const editor = can(user.role, "article.publish");
  const next = (status: ArticleStatus): Article => ({ ...a, status });
  const needsContent = () => {
    if (!a.title) throw new HttpError(400, "Add a headline first.");
    if (!a.categoryId) throw new HttpError(400, "Choose a category first.");
    if (!a.content && !a.summary) throw new HttpError(400, "Write the news content first.");
  };
  switch (action) {
    case "save":
      return a;
    case "submit":
      needsContent();
      if (a.status === "published") return a;
      return { ...next("pending"), reviewNote: "" };
    case "publish":
      if (!editor) throw new HttpError(403, "Only a publisher or admin can publish.");
      needsContent();
      return {
        ...next("published"),
        publishedAt: a.publishedAt ?? new Date().toISOString(),
        reviewNote: "",
        reviewedBy: user.name,
      };
    case "unpublish":
      if (!editor) throw new HttpError(403, "Only a publisher or admin can unpublish.");
      return next("draft");
    case "reject":
      if (!editor) throw new HttpError(403, "Only a publisher or admin can send news back.");
      return { ...next("rejected"), reviewNote: cleanText(note, 1000) || "Please revise.", reviewedBy: user.name };
    default:
      throw new HttpError(400, "Unknown action.");
  }
}

/** Can this user open/edit this article at all? */
export function canEdit(a: Article, user: User): boolean {
  if (can(user.role, "article.editAny")) return true;
  return a.authorId === user.id && a.status !== "published";
}

export function canDelete(a: Article, user: User): boolean {
  if (can(user.role, "article.delete")) return true;
  return a.authorId === user.id && a.status !== "published";
}
