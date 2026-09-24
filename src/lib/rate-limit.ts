import "server-only";

import { Prisma } from "@prisma/client";
import { headers } from "next/headers";

import { db } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { keyedDigest } from "@/lib/security";

export type RateLimitRule = {
  limit: number;
  windowSeconds: number;
};

export const rateLimits = {
  login: { limit: 8, windowSeconds: 15 * 60 },
  register: { limit: 5, windowSeconds: 60 * 60 },
  passwordReset: { limit: 4, windowSeconds: 60 * 60 },
  booking: { limit: 12, windowSeconds: 60 * 60 },
  message: { limit: 40, windowSeconds: 60 },
  upload: { limit: 15, windowSeconds: 60 * 60 },
  search: { limit: 120, windowSeconds: 60 },
  mutation: { limit: 80, windowSeconds: 60 },
} satisfies Record<string, RateLimitRule>;

async function requestAddress() {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "unknown";
}

export async function rateLimit(
  scope: string,
  rule: RateLimitRule,
  identity?: string,
) {
  const address = await requestAddress();
  const key = keyedDigest(`${scope}:${identity ?? address}:${address}`);
  const now = new Date();
  const resetAt = new Date(now.getTime() + rule.windowSeconds * 1000);

  const existing = await db.rateLimitBucket.findUnique({ where: { key } });
  if (!existing) {
    try {
      await db.rateLimitBucket.create({ data: { key, resetAt } });
      return;
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2002"
      ) {
        throw error;
      }
    }
  }

  if (!existing || existing.resetAt <= now) {
    await db.rateLimitBucket.updateMany({
      where: { key },
      data: { count: 1, resetAt },
    });
    return;
  }

  const updated = await db.rateLimitBucket.update({
    where: { key },
    data: { count: { increment: 1 } },
  });
  if (updated.count > rule.limit) {
    throw new ApiError(429, "Too many requests. Please try again later.", "RATE_LIMITED");
  }
}
