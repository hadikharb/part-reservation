import "server-only";

import { createHmac, randomBytes } from "node:crypto";

import { headers } from "next/headers";

import { env } from "@/lib/env";

export class SecurityError extends Error {
  constructor(message = "The request could not be verified") {
    super(message);
    this.name = "SecurityError";
  }
}

export async function assertSameOrigin() {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  const requestHost = requestHeaders.get("host");

  if (!origin) {
    if (env.NODE_ENV !== "production") return;
    throw new SecurityError("Missing request origin");
  }

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new SecurityError("Invalid request origin");
  }

  const allowedHosts = new Set<string>();
  try {
    allowedHosts.add(new URL(env.APP_URL).host);
  } catch {
    // Validated when the environment is loaded.
  }
  if (requestHost && env.NODE_ENV !== "production") allowedHosts.add(requestHost);

  if (!allowedHosts.has(originHost)) {
    throw new SecurityError("Cross-origin mutation rejected");
  }
}

export function safeReturnPath(value: FormDataEntryValue | null, fallback = "/") {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value;
}

export function opaqueToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

export function keyedDigest(value: string) {
  return createHmac("sha256", env.TASKI_SECRET).update(value).digest("hex");
}

export function safeFilename(value: string) {
  const extension = value.toLowerCase().match(/\.[a-z0-9]{2,5}$/)?.[0] ?? "";
  const stem = value
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 80);
  return `${stem || "file"}${extension}`;
}
