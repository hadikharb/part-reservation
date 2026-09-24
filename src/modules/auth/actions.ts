"use server";

import { hash, compare, hashSync } from "bcryptjs";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { rateLimits, rateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, opaqueToken, safeReturnPath } from "@/lib/security";
import { slugify } from "@/lib/utils";
import { sendEmail } from "@/modules/notifications/providers/email";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "./schemas";
import { createSession, destroyCurrentSession } from "./session";

export type AuthActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export const initialAuthState: AuthActionState = { status: "idle" };
const DUMMY_PASSWORD_HASH = hashSync("taski-invalid-password", 12);

function hashErrors(error: unknown) {
  if (error && typeof error === "object" && "flatten" in error) {
    return (error as { flatten(): { fieldErrors: Record<string, string[]> } }).flatten()
      .fieldErrors;
  }
  return undefined;
}

export async function loginAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  await assertSameOrigin();
  const result = loginSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) {
    return { status: "error", fieldErrors: hashErrors(result.error) };
  }
  await rateLimit("auth.login", rateLimits.login, result.data.email);

  const user = await db.user.findUnique({ where: { email: result.data.email } });
  const valid = await compare(result.data.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !valid) {
    return { status: "error", message: "auth.invalidCredentials" };
  }

  await createSession(user.id);
  redirect(safeReturnPath(result.data.callbackUrl ?? null, "/"));
}

export async function registerAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  await assertSameOrigin();
  const result = registerSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) {
    return { status: "error", fieldErrors: hashErrors(result.error) };
  }
  await rateLimit("auth.register", rateLimits.register, result.data.email);

  try {
    const passwordHash = await hash(result.data.password, 12);
    const user = await db.$transaction(async (transaction) => {
      const user = await transaction.user.create({
        data: {
          email: result.data.email,
          phone: result.data.phone || null,
          passwordHash,
          name: result.data.name,
          role: result.data.role,
          city: result.data.city || null,
        },
      });
      if (result.data.role === "PROVIDER") {
        await transaction.providerProfile.create({
          data: {
            userId: user.id,
            slug: `${slugify(result.data.name)}-${crypto.randomUUID().slice(0, 6)}`,
            businessName: result.data.name,
            description: "Tell customers about your experience and services.",
            profession: "Local service professional",
            serviceArea: result.data.city ? [result.data.city] : [],
            portfolio: [],
          },
        });
      }
      return user;
    });
    await createSession(user.id);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { status: "error", message: "auth.emailInUse" };
    }
    logger.error("auth.register", error);
    return { status: "error", message: "common.error" };
  }

  redirect(result.data.role === "PROVIDER" ? "/provider" : "/");
}

export async function logoutAction() {
  await assertSameOrigin();
  await destroyCurrentSession();
  redirect("/");
}

export async function forgotPasswordAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  await assertSameOrigin();
  const result = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) return { status: "error", fieldErrors: hashErrors(result.error) };
  await rateLimit("auth.password", rateLimits.passwordReset, result.data.email);

  const user = await db.user.findUnique({ where: { email: result.data.email } });
  if (user) {
    const token = opaqueToken();
    await db.passwordResetToken.create({
      data: {
        tokenHash: (await import("node:crypto")).createHash("sha256").update(token).digest("hex"),
        userId: user.id,
        expiresAt: new Date(Date.now() + 60 * 60_000),
      },
    });
    const { env } = await import("@/lib/env");
    const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
    try {
      await sendEmail({
        to: user.email,
        subject: "Reset your Taski password",
        text: `Reset your password within one hour: ${resetUrl}`,
        html: `<p>Reset your Taski password within one hour:</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      });
    } catch (error) {
      logger.error("auth.password_reset_email", error, { userId: user.id });
    }
  }
  return { status: "success", message: "auth.forgotSent" };
}

export async function resetPasswordAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  await assertSameOrigin();
  const result = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) return { status: "error", fieldErrors: hashErrors(result.error) };
  const { createHash } = await import("node:crypto");
  const tokenHash = createHash("sha256").update(result.data.token).digest("hex");
  const reset = await db.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!reset || reset.usedAt || reset.expiresAt <= new Date()) {
    return { status: "error", message: "The reset link is invalid or expired." };
  }

  const passwordHash = await hash(result.data.password, 12);
  await db.$transaction([
    db.user.update({
      where: { id: reset.userId },
      data: { passwordHash },
    }),
    db.passwordResetToken.update({
      where: { id: reset.id },
      data: { usedAt: new Date() },
    }),
    db.session.deleteMany({ where: { userId: reset.userId } }),
  ]);
  return { status: "success", message: "auth.resetSuccess" };
}
