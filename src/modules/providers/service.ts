import "server-only";

import { cache } from "react";
import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { dayBounds } from "@/modules/bookings/service";
import { trackEvent } from "@/modules/analytics/service";

const providerCardSelect = {
  id: true,
  slug: true,
  businessName: true,
  profession: true,
  verified: true,
  rating: true,
  reviewCount: true,
  completedJobs: true,
  isAvailable: true,
  responseRate: true,
  searchPriority: true,
  user: { select: { name: true, avatar: true, city: true } },
  services: {
    where: { active: true },
    orderBy: { priceFrom: "asc" as const },
    take: 1,
    select: { priceFrom: true, durationMinutes: true, name: true },
  },
} satisfies Prisma.ProviderProfileSelect;

export const getProviderBySlug = cache(async (slug: string) => {
  const provider = await db.providerProfile.findUnique({
    where: { slug },
    include: {
      user: { select: { id: true, name: true, avatar: true, city: true, createdAt: true } },
      services: {
        where: { active: true },
        orderBy: [{ priceFrom: "asc" }, { createdAt: "desc" }],
        include: {
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
        },
      },
      reviews: {
        where: { status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        take: 20,
        include: {
          customer: { select: { name: true, avatar: true } },
          service: { select: { name: true } },
        },
      },
      availability: { where: { isActive: true }, orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }] },
      subscriptions: {
        where: { status: "ACTIVE", currentPeriodEnd: { gt: new Date() } },
        select: { id: true, currentPeriodEnd: true },
        take: 1,
      },
    },
  });
  if (provider) {
    trackEvent("provider_profile_viewed", { source: "public_profile" }, { providerId: provider.id });
  }
  return provider;
});

export const getPopularProviders = cache(async (take = 8) =>
  db.providerProfile.findMany({
    where: { isAvailable: true, services: { some: { active: true } } },
    orderBy: [{ reviewCount: "desc" }, { rating: "desc" }],
    take,
    select: providerCardSelect,
  }),
);

export const getRecommendedProviders = cache(async (take = 8) =>
  db.providerProfile.findMany({
    where: { isAvailable: true, services: { some: { active: true } } },
    orderBy: [{ searchPriority: "desc" }, { rating: "desc" }, { completedJobs: "desc" }],
    take,
    select: providerCardSelect,
  }),
);

export const getEmergencyProviders = cache(async (take = 6) =>
  db.providerProfile.findMany({
    where: {
      isAvailable: true,
      services: {
        some: { active: true, category: { slug: "emergency-services" } },
      },
    },
    orderBy: [{ searchPriority: "desc" }, { rating: "desc" }],
    take,
    select: providerCardSelect,
  }),
);

export async function getProviderDashboard(providerId: string) {
  const now = new Date();
  const localDateParts = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Tunis", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const localDate = `${localDateParts.find((part) => part.type === "year")?.value}-${localDateParts.find((part) => part.type === "month")?.value}-${localDateParts.find((part) => part.type === "day")?.value}`;
  const { start, end } = dayBounds(localDate);
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  const [provider, todayBookings, upcomingBookings, revenue, monthlyRevenue, requests, eventCounts] =
    await Promise.all([
      db.providerProfile.findUnique({
        where: { id: providerId },
        include: {
          user: { select: { name: true, email: true, avatar: true, city: true } },
          subscriptions: {
            where: { status: "ACTIVE" },
            orderBy: { currentPeriodEnd: "desc" },
            take: 1,
          },
        },
      }),
      db.booking.findMany({
        where: {
          providerId,
          scheduledAt: { gte: start, lt: end },
          status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] },
        },
        include: { service: true, customer: { select: { name: true, avatar: true } } },
        orderBy: { scheduledAt: "asc" },
      }),
      db.booking.findMany({
        where: {
          providerId,
          scheduledAt: { gte: end },
          status: { in: ["PENDING", "CONFIRMED"] },
        },
        include: { service: true, customer: { select: { name: true, avatar: true } } },
        orderBy: { scheduledAt: "asc" },
        take: 8,
      }),
      db.booking.aggregate({
        where: { providerId, status: "COMPLETED" },
        _sum: { price: true },
        _count: true,
      }),
      db.booking.aggregate({
        where: { providerId, status: "COMPLETED", scheduledAt: { gte: monthStart } },
        _sum: { price: true },
        _count: true,
      }),
      db.booking.count({ where: { providerId, status: "PENDING" } }),
      db.analyticsEvent.groupBy({
        by: ["name"],
        where: {
          providerId,
          createdAt: { gte: new Date(Date.now() - 30 * 86400_000) },
          name: { in: ["provider_profile_viewed", "booking_requested", "booking_completed"] },
        },
        _count: true,
      }),
    ]);
  return { provider, todayBookings, upcomingBookings, revenue, monthlyRevenue, requests, eventCounts };
}

export async function isFavorite(userId: string, providerId: string) {
  const favorite = await db.favorite.findUnique({
    where: { userId_providerId: { userId, providerId } },
  });
  return Boolean(favorite);
}
