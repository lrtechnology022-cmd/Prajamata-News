import { NextResponse } from "next/server";
import { createSessionToken, handle, hashPassword, HttpError, passwordProblem, readJson, sameOrigin, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { updateUsers } from "@/lib/db";
import { newId } from "@/lib/ids";
import { cleanText } from "@/lib/sanitize";
import type { User } from "@/lib/types";

/** Creates the first Super Admin. Only works while there are no users at all. */
export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  const body = await readJson<{ name?: string; email?: string; password?: string }>(req);
  const name = cleanText(body.name, 80);
  const email = cleanText(body.email, 120).toLowerCase();
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Enter a name and a valid email.");
  const pwErr = passwordProblem(body.password ?? "");
  if (pwErr) throw new HttpError(400, pwErr);
  const user: User = {
    id: newId(),
    name,
    email,
    role: "super_admin",
    passwordHash: await hashPassword(body.password!),
    active: true,
    sessionVersion: 1,
    createdAt: new Date().toISOString(),
  };
  await updateUsers((users) => {
    if (users.length > 0) throw new HttpError(409, "Setup is already done. Please sign in.");
    return [user];
  });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(user), sessionCookieOptions());
  return res;
});
