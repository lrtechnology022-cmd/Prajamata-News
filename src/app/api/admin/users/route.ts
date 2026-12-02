import { NextResponse } from "next/server";
import { handle, hashPassword, HttpError, passwordProblem, readJson, requireApiUser } from "@/lib/auth";
import { updateUsers } from "@/lib/db";
import { newId } from "@/lib/ids";
import { manageableRoles } from "@/lib/roles";
import { cleanText } from "@/lib/sanitize";
import type { Role, User } from "@/lib/types";

export const POST = handle(async (req: Request) => {
  const actor = await requireApiUser(req, "user.manage");
  const b = await readJson<{ name?: string; email?: string; role?: Role; password?: string }>(req);
  const name = cleanText(b.name, 80);
  const email = cleanText(b.email, 120).toLowerCase();
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Enter a name and a valid email.");
  if (!b.role || !manageableRoles(actor.role).includes(b.role)) throw new HttpError(403, "You can't create a user with this role.");
  const pwErr = passwordProblem(b.password ?? "");
  if (pwErr) throw new HttpError(400, pwErr);
  const user: User = {
    id: newId(),
    name,
    email,
    role: b.role,
    passwordHash: await hashPassword(b.password!),
    active: true,
    sessionVersion: 1,
    createdAt: new Date().toISOString(),
  };
  await updateUsers((users) => {
    if (users.some((u) => u.email === email)) throw new HttpError(409, "A user with this email already exists.");
    return [...users, user];
  });
  return NextResponse.json({ id: user.id });
});
