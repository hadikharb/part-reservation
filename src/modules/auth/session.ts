import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { safeReturnPath } from "@/lib/security";

const SESSION_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_DAYS * 86400_000);
  await db.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt },
  });
  const cookieStore = await cookies();
  cookieStore.set(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    priority: "high",
  });
}

export async function destroyCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(env.SESSION_COOKIE_NAME)?.value;
  if (token) {
    await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  cookieStore.set(env.SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(env.SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        include: {
          providerProfile: {
            select: { id: true, slug: true, verified: true, businessName: true },
          },
        },
      },
    },
  });

  if (!session || session.expiresAt <= new Date()) {
    if (session) await db.session.delete({ where: { id: session.id } });
    return null;
  }

  if (Date.now() - session.lastSeenAt.getTime() > SESSION_REFRESH_INTERVAL_MS) {
    await db.session.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date() },
    });
  }

  return session.user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(callbackUrl = "/") {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(safeReturnPath(callbackUrl))}`);
  }
  return user;
}

export async function requireRole(roles: UserRole[], callbackUrl = "/") {
  const user = await requireUser(callbackUrl);
  if (!roles.includes(user.role)) redirect("/forbidden");
  return user;
}

export async function requireProvider(callbackUrl = "/provider") {
  const user = await requireRole(["PROVIDER"], callbackUrl);
  if (!user.providerProfile) redirect("/provider/profile");
  return { ...user, provider: user.providerProfile };
}

export async function requireApiUser() {
  const user = await getCurrentUser();
  if (!user) {
    const { ApiError } = await import("@/lib/api");
    throw new ApiError(401, "Authentication required", "UNAUTHENTICATED");
  }
  return user;
}
