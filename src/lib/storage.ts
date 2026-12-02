import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";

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

function netlifyBackend(): Backend {
  const store = () => getStore({ name: "prajamata", consistency: "strong" });
  return {
    async getJSON<T>(key: string) {
      return ((await store().get(key, { type: "json" })) as T | null) ?? null;
    },
    async setJSON(key, value) {
      await store().setJSON(key, value);
    },
    async getBytes(key) {
      return (await store().get(key, { type: "arrayBuffer" })) ?? null;
    },
    async setBytes(key, data) {
      await store().set(key, data);
    },
    async delete(key) {
      await store().delete(key);
    },
    async list(prefix) {
      const { blobs } = await store().list({ prefix });
      return blobs.map((b) => b.key);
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

let backend: Backend | null = null;
export function storage(): Backend {
  if (!backend) backend = isNetlify() ? netlifyBackend() : fsBackend();
  return backend;
}
