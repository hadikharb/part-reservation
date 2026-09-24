import "server-only";

import path from "node:path";

import { env } from "@/lib/env";
import { objectUrl, type PutObjectInput, type StorageProvider, type StoredObject } from "./types";

function headers() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase storage credentials are not configured");
  }
  return {
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

export class SupabaseStorageProvider implements StorageProvider {
  async put(input: PutObjectInput): Promise<StoredObject> {
    const key = path.posix.join(
      input.scope,
      input.resourceId ?? input.ownerId,
      `${crypto.randomUUID()}${input.extension}`,
    );
    const response = await fetch(
      `${env.SUPABASE_URL}/storage/v1/object/${env.SUPABASE_STORAGE_BUCKET}/${key}`,
      {
        method: "POST",
        headers: { ...headers(), "Content-Type": input.contentType, "x-upsert": "false" },
        body: new Uint8Array(input.bytes),
      },
    );
    if (!response.ok) throw new Error(`Supabase upload failed (${response.status})`);
    return { key, url: objectUrl(key), size: input.bytes.byteLength, contentType: input.contentType };
  }

  async get(key: string) {
    const response = await fetch(
      `${env.SUPABASE_URL}/storage/v1/object/${env.SUPABASE_STORAGE_BUCKET}/${key}`,
      { headers: headers() },
    );
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Supabase download failed (${response.status})`);
    return {
      bytes: Buffer.from(await response.arrayBuffer()),
      contentType: response.headers.get("content-type") ?? "application/octet-stream",
    };
  }

  async delete(key: string) {
    const response = await fetch(
      `${env.SUPABASE_URL}/storage/v1/object/${env.SUPABASE_STORAGE_BUCKET}/${key}`,
      { method: "DELETE", headers: headers() },
    );
    if (!response.ok && response.status !== 404) {
      throw new Error(`Supabase delete failed (${response.status})`);
    }
  }
}
