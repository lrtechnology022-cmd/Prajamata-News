import "server-only";
import { cache } from "react";
import { storage } from "./storage";
import type { Article, ArticleMeta, Category, Epaper, Settings, User } from "./types";

const K = {
  users: "db/users.json",
  categories: "db/categories.json",
  settings: "db/settings.json",
  articles: "db/articles.json",
  epapers: "db/epapers.json",
  articleBody: (id: string) => `articles/${id}.json`,
  epaperChunk: (id: string, n: number) => `epaper/${id}/${n}`,
};

/** Serialises read-modify-write updates of one document inside this server instance. */
const locks = new Map<string, Promise<unknown>>();
async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(key) ?? Promise.resolve();
  const run = prev.then(fn, fn);
  locks.set(
    key,
    run.catch(() => undefined),
  );
  return run;
}

async function update<T>(key: string, fallback: T, fn: (cur: T) => T | Promise<T>): Promise<T> {
  return withLock(key, async () => {
    const cur = (await storage().getJSON<T>(key)) ?? fallback;
    const next = await fn(cur);
    await storage().setJSON(key, next);
    return next;
  });
}

/* ---------------- settings ---------------- */

export const DEFAULT_SETTINGS: Settings = {
  siteName: "ପ୍ରଜାମତ",
  siteNameEn: "Prajamata",
  tagline: "ସତ୍ୟର ସ୍ୱର, ଜନତାର ମତ",
  about:
    "ପ୍ରଜାମତ ଏକ ଓଡ଼ିଆ ଦୈନିକ ଖବରକାଗଜ। ଆମେ ଓଡ଼ିଶା, ଦେଶ ଓ ବିଦେଶର ନିର୍ଭରଯୋଗ୍ୟ ଖବର ଆପଣଙ୍କ ପାଖରେ ପହଞ୍ଚାଉ।",
  address: "",
  phone: "",
  email: "",
  facebook: "",
  youtube: "",
  twitter: "",
  instagram: "",
  whatsapp: "",
  tickerText: "",
};

export const getSettings = cache(async (): Promise<Settings> => {
  const s = await storage().getJSON<Partial<Settings>>(K.settings);
  return { ...DEFAULT_SETTINGS, ...(s ?? {}) };
});

export async function saveSettings(s: Settings) {
  await storage().setJSON(K.settings, s);
}

/* ---------------- categories ---------------- */

const DEFAULT_CATEGORIES: Omit<Category, "id" | "order">[] = [
  { slug: "odisha", name: "ଓଡ଼ିଶା", nameEn: "Odisha" },
  { slug: "national", name: "ଜାତୀୟ", nameEn: "National" },
  { slug: "international", name: "ଆନ୍ତର୍ଜାତୀୟ", nameEn: "International" },
  { slug: "politics", name: "ରାଜନୀତି", nameEn: "Politics" },
  { slug: "business", name: "ବାଣିଜ୍ୟ", nameEn: "Business" },
  { slug: "sports", name: "ଖେଳ", nameEn: "Sports" },
  { slug: "entertainment", name: "ମନୋରଞ୍ଜନ", nameEn: "Entertainment" },
  { slug: "education", name: "ଶିକ୍ଷା", nameEn: "Education" },
  { slug: "health", name: "ସ୍ୱାସ୍ଥ୍ୟ", nameEn: "Health" },
  { slug: "crime", name: "ଅପରାଧ", nameEn: "Crime" },
  { slug: "opinion", name: "ମତାମତ", nameEn: "Opinion & Blogs" },
];

export const listCategories = cache(async (): Promise<Category[]> => {
  const cats = await storage().getJSON<Category[]>(K.categories);
  if (cats) return [...cats].sort((a, b) => a.order - b.order);
  return DEFAULT_CATEGORIES.map((c, i) => ({ ...c, id: c.slug, order: i }));
});

export async function saveCategories(cats: Category[]) {
  await storage().setJSON(K.categories, cats);
}

/* ---------------- users ---------------- */

export const listUsers = cache(async (): Promise<User[]> => (await storage().getJSON<User[]>(K.users)) ?? []);

export async function getUser(id: string) {
  return (await listUsers()).find((u) => u.id === id) ?? null;
}

export function updateUsers(fn: (users: User[]) => User[] | Promise<User[]>) {
  return update<User[]>(K.users, [], fn);
}

/* ---------------- articles ---------------- */

export const listArticles = cache(
  async (): Promise<ArticleMeta[]> => (await storage().getJSON<ArticleMeta[]>(K.articles)) ?? [],
);

export const getArticle = cache(async (id: string): Promise<Article | null> => {
  const meta = (await listArticles()).find((a) => a.id === id);
  if (!meta) return null;
  const body = await storage().getJSON<{ content: string }>(K.articleBody(id));
  return { ...meta, content: body?.content ?? "" };
});

export async function saveArticle(article: Article) {
  const { content, ...meta } = article;
  await storage().setJSON(K.articleBody(article.id), { content });
  await update<ArticleMeta[]>(K.articles, [], (list) => {
    const i = list.findIndex((a) => a.id === meta.id);
    if (i >= 0) list[i] = meta;
    else list.unshift(meta);
    return list;
  });
}

export async function deleteArticle(id: string) {
  await update<ArticleMeta[]>(K.articles, [], (list) => list.filter((a) => a.id !== id));
  await storage().delete(K.articleBody(id));
}

const byNewest = (a: ArticleMeta, b: ArticleMeta) =>
  (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt);

export const publishedArticles = cache(async (): Promise<ArticleMeta[]> =>
  (await listArticles()).filter((a) => a.status === "published").sort(byNewest),
);

/* ---------------- e-papers ---------------- */

export const listEpapers = cache(async (): Promise<Epaper[]> => {
  const list = (await storage().getJSON<Epaper[]>(K.epapers)) ?? [];
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
});

export const publishedEpapers = cache(async () => (await listEpapers()).filter((e) => e.status === "published"));

export async function getEpaper(id: string) {
  return (await listEpapers()).find((e) => e.id === id) ?? null;
}

export async function saveEpaper(ep: Epaper) {
  await update<Epaper[]>(K.epapers, [], (list) => {
    const i = list.findIndex((e) => e.id === ep.id);
    if (i >= 0) list[i] = ep;
    else list.unshift(ep);
    return list;
  });
}

export async function deleteEpaper(id: string) {
  const ep = await getEpaper(id);
  await update<Epaper[]>(K.epapers, [], (list) => list.filter((e) => e.id !== id));
  const keys = await storage().list(`epaper/${id}/`);
  const count = Math.max(ep?.chunkCount ?? 0, keys.length);
  await Promise.all(Array.from({ length: count }, (_, n) => storage().delete(K.epaperChunk(id, n))));
}

export async function setEpaperChunk(id: string, n: number, data: ArrayBuffer) {
  await storage().setBytes(K.epaperChunk(id, n), data);
}

export async function getEpaperChunk(id: string, n: number) {
  return storage().getBytes(K.epaperChunk(id, n));
}

export async function countEpaperChunks(id: string) {
  return (await storage().list(`epaper/${id}/`)).length;
}

/* ---------------- media ---------------- */

export async function saveMedia(key: string, data: ArrayBuffer) {
  await storage().setBytes(`media/${key}`, data);
}

export async function getMedia(key: string) {
  return storage().getBytes(`media/${key}`);
}
