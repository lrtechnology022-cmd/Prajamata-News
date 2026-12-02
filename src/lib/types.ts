export type Role = "super_admin" | "admin" | "publisher" | "writer";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  active: boolean;
  /** Bumped on password change / deactivation to sign out existing sessions. */
  sessionVersion: number;
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash" | "sessionVersion">;

export interface Category {
  id: string;
  slug: string;
  name: string; // Odia
  nameEn: string;
  order: number;
}

export type ArticleStatus = "draft" | "pending" | "published" | "rejected";

export interface Photo {
  url: string;
  caption?: string;
}

/** Article metadata kept in the index (everything except the body). */
export interface ArticleMeta {
  id: string;
  title: string;
  summary: string;
  categoryId: string;
  tags: string[];
  location: string;
  cover: Photo | null;
  gallery: Photo[];
  authorId: string;
  authorName: string;
  status: ArticleStatus;
  featured: boolean;
  breaking: boolean;
  reviewNote: string;
  reviewedBy: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface Article extends ArticleMeta {
  content: string; // sanitized HTML
}

export type EpaperStatus = "uploading" | "published" | "hidden";

export interface Epaper {
  id: string;
  date: string; // YYYY-MM-DD
  edition: string;
  title: string;
  pages: number;
  size: number;
  chunkCount: number;
  thumbUrl: string;
  status: EpaperStatus;
  uploadedBy: string;
  uploadedByName: string;
  createdAt: string;
}

export interface Settings {
  siteName: string;
  siteNameEn: string;
  tagline: string;
  about: string;
  address: string;
  phone: string;
  email: string;
  facebook: string;
  youtube: string;
  twitter: string;
  instagram: string;
  whatsapp: string;
  tickerText: string;
}
