import type { SubscriptionPlan } from "@prisma/client";

import { env } from "@/lib/env";

export const platformConfig = {
  name: "Taski",
  tagline: "Find someone. Get it done.",
  defaultCurrency: "TND",
  defaultTimezone: env.DEFAULT_TIMEZONE,
  defaultLocale: env.DEFAULT_LOCALE,
  platformFeePercent: env.PLATFORM_FEE_PERCENT,
  maxUploadBytes: 5 * 1024 * 1024,
  allowedImageTypes: ["image/jpeg", "image/png", "image/webp"] as const,
  bookingLeadMinutes: 60,
  maxBookingDaysAhead: 90,
  proSearchPriority: 20,
  countries: ["TN"] as const,
  plans: {
    PRO_MONTHLY: {
      id: "PRO_MONTHLY" satisfies SubscriptionPlan,
      name: "Taski Pro monthly",
      price: env.PRO_MONTHLY_PRICE_TND,
      interval: "month" as const,
    },
    PRO_YEARLY: {
      id: "PRO_YEARLY" satisfies SubscriptionPlan,
      name: "Taski Pro yearly",
      price: env.PRO_YEARLY_PRICE_TND,
      interval: "year" as const,
    },
  },
};
