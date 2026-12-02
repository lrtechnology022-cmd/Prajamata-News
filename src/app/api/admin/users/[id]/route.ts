import { NextResponse } from "next/server";
import { handle, hashPassword, HttpError, passwordProblem, readJson, requireApiUser } from "@/lib/auth";
import { updateUsers } from "@/lib/db";
import { manageableRoles } from "@/lib/roles";
import { cleanText } from "@/lib/sanitize";
import type { Role, User } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

function guard(actor: User, users: User[], id: string) {
  const target = users.find((u) => u.id === id);
  if (!target) throw new HttpError(404, "User not found.");
  if (target.id === actor.id) throw new HttpError(400, "Use 'My profile' to change your own account.");
  if (!manageableRoles(actor.role).includes(target.role)) throw new HttpError(403, "You can't change this user.");
  return target;
}

function keepOneSuperAdmin(users: User[]) {
  if (!users.some((u) => u.role === "super_admin" && u.active)) throw new HttpError(400, "There must be at least one active Super Admin.");
  return users;
}

export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const actor = await requireApiUser(req, "user.manage");
  const id = (await params).id;
  const b = await readJson<{ name?: string; role?: Role; active?: boolean; password?: string }>(req);
  let newHash: string | null = null;
  if (b.password) {
    const err = passwordProblem(b.password);
    if (err) throw new HttpError(400, err);
    newHash = await hashPassword(b.password);
  }
  await updateUsers((users) => {
    const t = guard(actor, users, id);
    const next: User = { ...t };
    if (b.name !== undefined) next.name = cleanText(b.name, 80) || t.name;
    if (b.role !== undefined) {
      if (!manageableRoles(actor.role).includes(b.role)) throw new HttpError(403, "You can't give this role.");
      next.role = b.role;
    }
    if (b.active !== undefined) next.active = Boolean(b.active);
    if (newHash) next.passwordHash = newHash;
    if (newHash || next.active !== t.active || next.role !== t.role) next.sessionVersion = t.sessionVersion + 1;
    return keepOneSuperAdmin(users.map((u) => (u.id === id ? next : u)));
  });
  return NextResponse.json({ ok: true });
});

export const DELETE = handle(async (req: Request, { params }: Ctx) => {
  const actor = await requireApiUser(req, "user.manage");
  const id = (await params).id;
  await updateUsers((users) => {
    guard(actor, users, id);
    return keepOneSuperAdmin(users.filter((u) => u.id !== id));
  });
  return NextResponse.json({ ok: true });
});
