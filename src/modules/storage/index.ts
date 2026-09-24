import "server-only";

import { env } from "@/lib/env";
import { LocalStorageProvider } from "./local";
import { SupabaseStorageProvider } from "./supabase";
import type { StorageProvider } from "./types";

let provider: StorageProvider | undefined;

export function storage(): StorageProvider {
  if (env.NODE_ENV === "production" && env.STORAGE_PROVIDER === "local") {
    throw new Error("Local storage is disabled in production; configure Supabase or another provider");
  }
  provider ??=
    env.STORAGE_PROVIDER === "supabase"
      ? new SupabaseStorageProvider()
      : new LocalStorageProvider();
  return provider;
}

export { objectUrl } from "./types";
export type { PutObjectInput, StorageProvider, StoredObject } from "./types";
