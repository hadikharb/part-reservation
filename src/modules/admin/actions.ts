"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { requireRole } from "@/modules/auth/session";
import {
  categoryAdminSchema,
  reportActionSchema,
  userRoleSchema,
  verificationActionSchema,
} from "./schemas";
import {
  cancelSubscriptionAsAdmin,
  decideReport,
  decideVerification,
  moderateReviewAsAdmin,
  saveCategory,
  updateUserRole,
  notifyProviderVerification,
} from "./service";
import { idSchema } from "@/lib/validation";
import { z } from "zod";

async function admin() {
  await assertSameOrigin();
  const user = await requireRole(["ADMIN"], "/admin");
  await rateLimit("admin.mutation", rateLimits.mutation, user.id);
  return user;
}

export async function updateUserRoleAction(formData: FormData) {
  const user = await admin();
  const values = userRoleSchema.parse(Object.fromEntries(formData));
  await updateUserRole({ adminId: user.id, ...values });
  revalidatePath("/admin/users");
}

export async function saveCategoryAction(formData: FormData) {
  const user = await admin();
  const values = categoryAdminSchema.parse(Object.fromEntries(formData));
  await saveCategory({ adminId: user.id, ...values });
  revalidatePath("/admin/categories");
  redirect("/admin/categories?saved=true");
}

export async function toggleCategoryAction(formData: FormData) {
  const user = await admin();
  const id = idSchema.parse(formData.get("id"));
  await db.$transaction(async (transaction) => {
    const category = await transaction.category.findUniqueOrThrow({ where: { id }, select: { isActive: true } });
    await transaction.category.update({ where: { id }, data: { isActive: !category.isActive } });
    await transaction.adminAction.create({ data: { adminId: user.id, action: "CATEGORY_TOGGLED", entityType: "Category", entityId: id } });
  });
  revalidatePath("/admin/categories");
}

export async function cancelSubscriptionAction(formData: FormData) {
  const user = await admin();
  const subscriptionId = idSchema.parse(formData.get("subscriptionId"));
  await cancelSubscriptionAsAdmin({ adminId: user.id, subscriptionId });
  revalidatePath("/admin/subscriptions");
}

export async function decideVerificationAction(formData: FormData) {
  const user = await admin();
  const values = verificationActionSchema.parse(Object.fromEntries(formData));
  const request = await decideVerification({ adminId: user.id, ...values });
  const provider = await (await import("@/lib/db")).db.providerProfile.findUnique({ where: { id: request.providerId }, select: { userId: true } });
  if (provider) await notifyProviderVerification({ providerUserId: provider.userId, approved: values.decision === "APPROVED" });
  revalidatePath("/admin/verifications");
}

export async function decideReportAction(formData: FormData) {
  const user = await admin();
  const values = reportActionSchema.parse(Object.fromEntries(formData));
  await decideReport({ adminId: user.id, ...values });
  revalidatePath("/admin/reports");
}

export async function moderateReviewAction(formData: FormData) {
  const user = await admin();
  const reviewId = idSchema.parse(formData.get("reviewId"));
  const status = z.enum(["PUBLISHED", "REJECTED"]).parse(formData.get("status"));
  await moderateReviewAsAdmin({ adminId: user.id, reviewId, status });
  revalidatePath("/admin/reviews");
}
