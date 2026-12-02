import "server-only";
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getUser } from "./db";
import { can, type Permission } from "./roles";
import { storage } from "./storage";
import type { PublicUser, User } from "./types";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
export const SESSION_COOKIE = "pm_session";
const SESSION_DAYS = 7;

/* ---------- passwords ---------- */

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(pw, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(pw, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(expected, actual);
}

export function passwordProblem(pw: string): string | null {
  if (typeof pw !== "string" || pw.length < 8) return "Password must be at least 8 characters.";
  return null;
}

/* ---------- session token ---------- */

let secretPromise: Promise<string> | null = null;
function getSecret(): Promise<string> {
  if (process.env.AUTH_SECRET) return Promise.resolve(process.env.AUTH_SECRET);
  // No AUTH_SECRET configured: generate one once and keep it in private storage.
  secretPromise ??= (async () => {
    const key = "config/auth-secret.json";
    const saved = await storage().getJSON<{ secret: string }>(key);
    if (saved?.secret) return saved.secret;
    const secret = randomBytes(32).toString("hex");
    await storage().setJSON(key, { secret });
    return secret;
  })().catch((e) => {
    secretPromise = null;
    throw e;
  });
  return secretPromise;
}

interface SessionPayload {
  uid: string;
  v: number;
  exp: number;
}

async function sign(data: string) {
  return createHmac("sha256", await getSecret()).update(data).digest("base64url");
}

export async function createSessionToken(user: User): Promise<string> {
  const payload: SessionPayload = { uid: user.id, v: user.sessionVersion, exp: Date.now() + SESSION_DAYS * 864e5 };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${await sign(data)}`;
}

async function readToken(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(await sign(data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as SessionPayload;
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  };
}

/* ---------- current user ---------- */

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const p = await readToken(token);
  if (!p) return null;
  const user = await getUser(p.uid);
  if (!user || !user.active || user.sessionVersion !== p.v) return null;
  return user;
}

export function toPublicUser(u: User): PublicUser {
  return { id: u.id, name: u.name, email: u.email, role: u.role, active: u.active, createdAt: u.createdAt };
}

/** For admin pages: redirects to login when signed out, or to the dashboard when not allowed. */
export async function requirePageUser(perm?: Permission): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (perm && !can(user.role, perm)) redirect("/admin");
  return user;
}

/* ---------- API helpers ---------- */

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (new URL(origin).host !== host) throw new HttpError(403, "Cross-site request blocked.");
}

export async function requireApiUser(req: Request, perm?: Permission): Promise<User> {
  if (req.method !== "GET") sameOrigin(req);
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Please sign in again.");
  if (perm && !can(user.role, perm)) throw new HttpError(403, "You don't have permission to do this.");
  return user;
}

/** Wraps a route handler so thrown HttpErrors become JSON error responses. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: "Something went wrong on the server." }, { status: 500 });
    }
  };
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "Invalid request body.");
  }
}
