import { NextResponse } from "next/server";
import { handle, readJson, requireApiUser } from "@/lib/auth";
import { DEFAULT_SETTINGS, saveSettings } from "@/lib/db";
import { cleanText } from "@/lib/sanitize";
import type { Settings } from "@/lib/types";

export const PUT = handle(async (req: Request) => {
  await requireApiUser(req, "settings.manage");
  const b = await readJson<Partial<Settings>>(req);
  const s = { ...DEFAULT_SETTINGS };
  for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    const v = cleanText(b[k], k === "about" ? 3000 : 300);
    s[k] = v || (k === "siteName" || k === "siteNameEn" ? DEFAULT_SETTINGS[k] : "");
  }
  for (const k of ["facebook", "youtube", "twitter", "instagram"] as const) {
    if (s[k] && !/^https?:\/\//.test(s[k])) s[k] = `https://${s[k]}`;
  }
  await saveSettings(s);
  return NextResponse.json({ ok: true });
});
