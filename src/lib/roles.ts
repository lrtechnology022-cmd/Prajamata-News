import type { Role } from "./types";

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  publisher: "Publisher",
  writer: "Content Writer",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  super_admin: "Full control: everything an admin can do, plus manage admins and site settings.",
  admin: "Upload e-papers, publish news, manage categories and staff (publishers and writers).",
  publisher: "Review, edit and publish news written by content writers.",
  writer: "Write news and blogs, then send them to a publisher for review.",
};

export type Permission =
  | "article.editAny"
  | "article.publish"
  | "article.delete"
  | "epaper.manage"
  | "category.manage"
  | "user.manage"
  | "settings.manage";

const PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: [
    "article.editAny",
    "article.publish",
    "article.delete",
    "epaper.manage",
    "category.manage",
    "user.manage",
    "settings.manage",
  ],
  admin: ["article.editAny", "article.publish", "article.delete", "epaper.manage", "category.manage", "user.manage", "settings.manage"],
  publisher: ["article.editAny", "article.publish", "article.delete"],
  writer: [],
};

export function can(role: Role, perm: Permission): boolean {
  return PERMISSIONS[role].includes(perm);
}

/** Roles a user with `role` may create, edit or remove. */
export function manageableRoles(role: Role): Role[] {
  if (role === "super_admin") return ["super_admin", "admin", "publisher", "writer"];
  if (role === "admin") return ["publisher", "writer"];
  return [];
}
