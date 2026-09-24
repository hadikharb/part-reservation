import "server-only";

import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

export type AnalyticsEventName =
  | "user_registered"
  | "provider_registered"
  | "search_performed"
  | "provider_profile_viewed"
  | "booking_requested"
  | "booking_completed"
  | "subscription_started";

export function trackEvent(
  name: AnalyticsEventName,
  properties?: Prisma.InputJsonValue,
  context?: { userId?: string; providerId?: string },
) {
  void db.analyticsEvent
    .create({
      data: { name, properties, userId: context?.userId, providerId: context?.providerId },
    })
    .catch((error) => logger.error("analytics.track", error, { name }));
}
