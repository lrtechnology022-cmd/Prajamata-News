import { NextResponse } from "next/server";
import { createSessionToken, handle, HttpError, readJson, sameOrigin, SESSION_COOKIE, sessionCookieOptions, verifyPassword } from "@/lib/auth";
import { listUsers } from "@/lib/db";

export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  const { email, password } = await readJson<{ email?: string; password?: string }>(req);
  const user = (await listUsers()).find((u) => u.email === String(email ?? "").trim().toLowerCase());
  const ok = user && user.active && (await verifyPassword(String(password ?? ""), user.passwordHash));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600));
    throw new HttpError(401, user && !user.active ? "This account is disabled." : "Wrong email or password.");
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(user), sessionCookieOptions());
  return res;
});
