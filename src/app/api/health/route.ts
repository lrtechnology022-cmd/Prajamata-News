import { NextResponse } from "next/server";
import { storage, storageKind } from "@/lib/storage";

/** Health check: confirms the server can read from storage. Read-only. */
export async function GET() {
  const t = Date.now();
  try {
    const timeout = new Promise<never>((_, rej) => setTimeout(() => rej(new Error("storage read timed out")), 15000));
    await Promise.race([storage().getJSON("db/settings.json"), timeout]);
    return NextResponse.json({ ok: true, storage: storageKind(), ms: Date.now() - t });
  } catch (e) {
    return NextResponse.json(
      { ok: false, storage: storageKind(), ms: Date.now() - t, error: e instanceof Error ? e.message : String(e) },
      { status: 503 },
    );
  }
}
