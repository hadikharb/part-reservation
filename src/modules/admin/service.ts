import "server-only";

import { db } from "@/lib/db";
import { trackEvent } from "@/modules/analytics/service";
import { safeNotify } from "@/modules/notifications/service";
import { moderateReview } from "@/modules/reviews/service";

export type AdminSection =
  | "users"
  | "providers"
  | "bookings"
  | "categories"
  | "reviews"
  | "verifications"
  | "reports"
  | "subscriptions";

export async function getAdminOverview() {
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [
    users,
    providers,
    bookings,
    completedBookings,
    pendingVerifications,
    openReports,
    activeSubscriptions,
    revenue,
    newUsers,
    newProviders,
    completedThisMonth,
    searches,
  ] = await Promise.all([
    db.user.count(),
    db.providerProfile.count(),
    db.booking.count(),
    db.booking.count({ where: { status: "COMPLETED" } }),
    db.verificationRequest.count({ where: { status: "PENDING" } }),
    db.report.count({ where: { status: { in: ["OPEN", "REVIEWING"] } } }),
    db.subscription.count({ where: { status: "ACTIVE", currentPeriodEnd: { gt: new Date() } } }),
    db.payment.aggregate({ where: { status: "SUCCEEDED" }, _sum: { amount: true } }),
    db.user.count({ where: { createdAt: { gte: monthStart } } }),
    db.providerProfile.count({ where: { createdAt: { gte: monthStart } } }),
    db.booking.count({ where: { status: "COMPLETED", scheduledAt: { gte: monthStart } } }),
    db.analyticsEvent.count({ where: { name: "search_performed", createdAt: { gte: monthStart } } }),
  ]);
  return {
    users,
    providers,
    bookings,
    completedBookings,
    pendingVerifications,
    openReports,
    activeSubscriptions,
    revenue: revenue._sum.amount ?? 0,
    newUsers,
    newProviders,
    completedThisMonth,
    searches,
    conversionRate: bookings ? Math.round((completedBookings / bookings) * 100) : 0,
  };
}

export async function getAdminSection(section: AdminSection) {
  switch (section) {
    case "users":
      return db.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { id: true, name: true, email: true, role: true, city: true, createdAt: true, providerProfile: { select: { businessName: true, verified: true } } },
      });
    case "providers":
      return db.providerProfile.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { user: { select: { name: true, email: true, city: true } }, subscriptions: { where: { status: "ACTIVE" }, take: 1 } },
      });
    case "bookings":
      return db.booking.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { customer: { select: { name: true, email: true } }, provider: { select: { businessName: true } }, service: { select: { name: true } } },
      });
    case "categories":
      return db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { services: true } } } });
    case "reviews":
      return db.review.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { customer: { select: { name: true } }, provider: { select: { businessName: true } } } });
    case "verifications":
      return db.verificationRequest.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { provider: { select: { businessName: true } }, user: { select: { name: true, email: true } } } });
    case "reports":
      return db.report.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { reporter: { select: { name: true, email: true } }, provider: { select: { businessName: true } } } });
    case "subscriptions":
      return db.subscription.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { name: true, email: true } }, provider: { select: { businessName: true } } } });
  }
}

export async function updateUserRole(input: { adminId: string; userId: string; role: "CUSTOMER" | "PROVIDER" | "ADMIN" }) {
  if (input.adminId === input.userId) throw new Error("You cannot change your own role");
  return db.$transaction(async (transaction) => {
    const current = await transaction.user.findUnique({ where: { id: input.userId }, include: { providerProfile: { select: { id: true } } } });
    if (!current) throw new Error("User not found");
    const user = await transaction.user.update({ where: { id: input.userId }, data: { role: input.role } });
    if (input.role === "PROVIDER" && !current.providerProfile) {
      await transaction.providerProfile.create({ data: { userId: user.id, slug: `${user.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${crypto.randomUUID().slice(0, 6)}`, businessName: user.name, description: "Provider profile pending completion.", profession: "Local service professional", serviceArea: user.city ? [user.city] : [], portfolio: [] } });
    }
    await transaction.adminAction.create({ data: { adminId: input.adminId, action: "USER_ROLE_UPDATED", entityType: "User", entityId: input.userId, metadata: { role: input.role } } });
    return user;
  });
}

export async function saveCategory(input: {
  adminId: string;
  id?: string;
  slug: string;
  name: string;
  nameFr: string;
  nameAr: string;
  description?: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}) {
  return db.$transaction(async (transaction) => {
    const data = { slug: input.slug, name: input.name, nameFr: input.nameFr, nameAr: input.nameAr, description: input.description || null, icon: input.icon, sortOrder: input.sortOrder, isActive: input.isActive };
    const category = input.id
      ? await transaction.category.update({ where: { id: input.id }, data })
      : await transaction.category.create({ data });
    await transaction.adminAction.create({ data: { adminId: input.adminId, action: input.id ? "CATEGORY_UPDATED" : "CATEGORY_CREATED", entityType: "Category", entityId: category.id } });
    return category;
  });
}

export async function decideVerification(input: { adminId: string; requestId: string; decision: "APPROVED" | "REJECTED" }) {
  return db.$transaction(async (transaction) => {
    const request = await transaction.verificationRequest.update({ where: { id: input.requestId }, data: { status: input.decision, reviewedById: input.adminId, reviewedAt: new Date() } });
    if (input.decision === "APPROVED") await transaction.providerProfile.update({ where: { id: request.providerId }, data: { verified: true } });
    await transaction.adminAction.create({ data: { adminId: input.adminId, action: `VERIFICATION_${input.decision}`, entityType: "VerificationRequest", entityId: request.id } });
    return request;
  });
}

export async function decideReport(input: { adminId: string; reportId: string; decision: "REVIEWING" | "RESOLVED" | "DISMISSED"; resolution?: string }) {
  return db.$transaction(async (transaction) => {
    const report = await transaction.report.update({ where: { id: input.reportId }, data: { status: input.decision, resolution: input.resolution, reviewedById: input.adminId } });
    await transaction.adminAction.create({ data: { adminId: input.adminId, action: `REPORT_${input.decision}`, entityType: "Report", entityId: report.id } });
    return report;
  });
}

export async function cancelSubscriptionAsAdmin(input: { adminId: string; subscriptionId: string }) {
  return db.$transaction(async (transaction) => {
    const subscription = await transaction.subscription.update({ where: { id: input.subscriptionId }, data: { status: "CANCELED", cancelAtPeriodEnd: true } });
    await transaction.providerProfile.update({ where: { id: subscription.providerId }, data: { searchPriority: 0 } });
    await transaction.adminAction.create({ data: { adminId: input.adminId, action: "SUBSCRIPTION_CANCELED", entityType: "Subscription", entityId: subscription.id } });
    return subscription;
  });
}

export async function moderateReviewAsAdmin(input: { adminId: string; reviewId: string; status: "PUBLISHED" | "REJECTED" }) {
  return moderateReview(input);
}

export async function notifyProviderVerification(input: { providerUserId: string; approved: boolean }) {
  await safeNotify({ userId: input.providerUserId, type: "VERIFICATION", title: input.approved ? "Profile verified" : "Verification needs attention", body: input.approved ? "Your Taski profile is now verified." : "Review your verification documents and try again.", data: { url: "/provider/profile" } });
}

export { trackEvent };
