import { NextResponse } from "next/server";
import { createSessionToken, handle, hashPassword, HttpError, passwordProblem, readJson, requireApiUser, SESSION_COOKIE, sessionCookieOptions, verifyPassword } from "@/lib/auth";
import { updateUsers } from "@/lib/db";
import { cleanText } from "@/lib/sanitize";
import type { User } from "@/lib/types";

export const PATCH = handle(async (req: Request) => {
  const me = await requireApiUser(req);
  const b = await readJson<{ name?: string; currentPassword?: string; newPassword?: string }>(req);
  let newHash: string | null = null;
  if (b.newPassword) {
    if (!(await verifyPassword(b.currentPassword ?? "", me.passwordHash))) throw new HttpError(400, "Current password is wrong.");
    const err = passwordProblem(b.newPassword);
    if (err) throw new HttpError(400, err);
    newHash = await hashPassword(b.newPassword);
  }
  let updated: User | undefined;
  await updateUsers((users) =>
    users.map((u) => {
      if (u.id !== me.id) return u;
      updated = { ...u, name: cleanText(b.name, 80) || u.name };
      if (newHash) updated = { ...updated, passwordHash: newHash, sessionVersion: u.sessionVersion + 1 };
      return updated;
    }),
  );
  const res = NextResponse.json({ ok: true });
  if (updated && newHash) res.cookies.set(SESSION_COOKIE, await createSessionToken(updated), sessionCookieOptions());
  return res;
});
