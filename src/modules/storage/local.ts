import "server-only";

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/lib/env";
import { objectUrl, type PutObjectInput, type StorageProvider, type StoredObject } from "./types";

function resolveKey(key: string) {
  const normalized = path.posix.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
  const root = path.resolve(/* turbopackIgnore: true */ process.cwd(), env.STORAGE_LOCAL_PATH);
  const target = path.resolve(/* turbopackIgnore: true */ root, normalized);
  if (!target.startsWith(`${root}${path.sep}`)) throw new Error("Invalid storage key");
  return target;
}

export class LocalStorageProvider implements StorageProvider {
  async put(input: PutObjectInput): Promise<StoredObject> {
    const key = path.posix.join(
      input.scope,
      input.resourceId ?? input.ownerId,
      `${crypto.randomUUID()}${input.extension}`,
    );
    const target = resolveKey(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, input.bytes, { flag: "wx" });
    return { key, url: objectUrl(key), size: input.bytes.byteLength, contentType: input.contentType };
  }

  async get(key: string) {
    try {
      const bytes = await readFile(resolveKey(key));
      const extension = path.extname(key).toLowerCase();
      const contentType =
        extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg";
      return { bytes, contentType };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async delete(key: string) {
    await rm(resolveKey(key), { force: true });
  }
}
