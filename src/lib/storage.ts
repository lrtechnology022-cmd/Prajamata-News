import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * Key/value storage for JSON documents and binary files (PDF chunks, photos).
 *
 * - On Netlify it uses Netlify Blobs (no external database needed).
 * - Everywhere else it uses the local `.data/` folder.
 *
 * Force one or the other with STORAGE=netlify or STORAGE=fs.
 */
interface Backend {
  getJSON<T>(key: string): Promise<T | null>;
  setJSON(key: string, value: unknown): Promise<void>;
  getBytes(key: string): Promise<ArrayBuffer | null>;
  setBytes(key: string, data: ArrayBuffer): Promise<void>;
  delete(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
}

function isNetlify(): boolean {
  const forced = process.env.STORAGE;
  if (forced === "netlify") return true;
  if (forced === "fs") return false;
  return Boolean(
    process.env.NETLIFY_BLOBS_CONTEXT ||
      (globalThis as { netlifyBlobsContext?: unknown }).netlifyBlobsContext ||
      process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME,
  );
}

interface BlobsContext {
  edgeURL?: string;
  uncachedEdgeURL?: string;
  token: string;
  siteID: string;
}

function blobsContext(): BlobsContext {
  const g = (globalThis as { netlifyBlobsContext?: string }).netlifyBlobsContext;
  const raw = process.env.NETLIFY_BLOBS_CONTEXT || g;
  if (!raw) throw new Error("Netlify Blobs is not available in this environment.");
  return JSON.parse(Buffer.from(raw, "base64").toString("utf8")) as BlobsContext;
}

/**
 * Talks to Netlify Blobs over HTTP directly (strongly consistent edge endpoint). The official client hung inside
 * the Next.js server function on Netlify, so this keeps the same protocol with explicit timeouts and errors.
 */
function netlifyBackend(): Backend {
  const STORE = "site:prajamata";
  const base = () => {
    const ctx = blobsContext();
    const origin = ctx.uncachedEdgeURL || ctx.edgeURL;
    if (!origin) throw new Error("Netlify Blobs edge URL missing.");
    return { url: `${origin}/${ctx.siteID}/${STORE}`, auth: `Bearer ${ctx.token}` };
  };
  const call = async (method: string, key: string | null, init: { body?: BodyInit; query?: Record<string, string> } = {}) => {
    const { url, auth } = base();
    const u = new URL(key ? `${url}/${key}` : url);
    for (const [k, v] of Object.entries(init.query ?? {})) u.searchParams.set(k, v);
    let lastErr: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(u, {
          method,
          body: init.body,
          headers: { authorization: auth, ...(method === "PUT" ? { "cache-control": "max-age=0, stale-while-revalidate=60" } : {}) },
          cache: "no-store",
          signal: AbortSignal.timeout(20_000),
        });
        if (res.status === 429 || res.status >= 500) {
          lastErr = new Error(`Netlify Blobs ${method} ${key ?? ""} failed: HTTP ${res.status}`);
          await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
          continue;
        }
        return res;
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr;
  };
  const read = async (key: string) => {
    const res = await call("GET", key);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Netlify Blobs GET ${key} failed: HTTP ${res.status}`);
    return res;
  };
  const write = async (key: string, body: BodyInit) => {
    const res = await call("PUT", key, { body });
    if (!res.ok) throw new Error(`Netlify Blobs PUT ${key} failed: HTTP ${res.status}`);
  };
  return {
    async getJSON<T>(key: string) {
      const res = await read(key);
      return res ? ((await res.json()) as T) : null;
    },
    async setJSON(key, value) {
      await write(key, JSON.stringify(value));
    },
    async getBytes(key) {
      const res = await read(key);
      return res ? await res.arrayBuffer() : null;
    },
    async setBytes(key, data) {
      await write(key, new Uint8Array(data));
    },
    async delete(key) {
      const res = await call("DELETE", key);
      if (!res.ok && res.status !== 404) throw new Error(`Netlify Blobs DELETE ${key} failed: HTTP ${res.status}`);
    },
    async list(prefix) {
      const keys: string[] = [];
      let cursor: string | undefined;
      do {
        const res = await call("GET", null, { query: { prefix, ...(cursor ? { cursor } : {}) } });
        if (!res.ok) throw new Error(`Netlify Blobs list failed: HTTP ${res.status}`);
        const data = (await res.json()) as { blobs?: { key: string }[]; next_cursor?: string };
        keys.push(...(data.blobs ?? []).map((b) => b.key));
        cursor = data.next_cursor;
      } while (cursor);
      return keys;
    },
  };
}

function fsBackend(): Backend {
  const root = path.join(process.cwd(), ".data");
  const file = (key: string) => {
    const p = path.join(root, ...key.split("/"));
    if (!p.startsWith(root)) throw new Error("Bad storage key");
    return p;
  };
  const read = async (key: string) => {
    try {
      return await fs.readFile(file(key));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  };
  const write = async (key: string, data: Buffer | string) => {
    const p = file(key);
    await fs.mkdir(path.dirname(p), { recursive: true });
    const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, data);
    await fs.rename(tmp, p);
  };
  return {
    async getJSON<T>(key: string) {
      const buf = await read(key);
      return buf ? (JSON.parse(buf.toString("utf8")) as T) : null;
    },
    async setJSON(key, value) {
      await write(key, JSON.stringify(value));
    },
    async getBytes(key) {
      const buf = await read(key);
      return buf ? buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) : null;
    },
    async setBytes(key, data) {
      await write(key, Buffer.from(data));
    },
    async delete(key) {
      await fs.rm(file(key), { force: true });
    },
    async list(prefix) {
      const dir = file(prefix.replace(/\/$/, ""));
      try {
        const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true });
        return entries
          .filter((e) => e.isFile() && !e.name.endsWith(".tmp"))
          .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join("/"));
      } catch {
        return [];
      }
    },
  };
}

export function storageKind(): "netlify" | "fs" {
  return isNetlify() ? "netlify" : "fs";
}

let backend: Backend | null = null;
export function storage(): Backend {
  if (!backend) backend = isNetlify() ? netlifyBackend() : fsBackend();
  return backend;
}
