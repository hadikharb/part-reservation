import type { BookingStatus } from "@prisma/client";

import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/i18n";
import { Badge } from "@/components/ui/primitives";

export async function BookingStatusBadge({ status, locale }: { status: BookingStatus; locale: Locale }) {
  const t = await getDictionary(locale);
  const labels: Record<BookingStatus, string> = {
    PENDING: t["booking.pending"],
    CONFIRMED: t["booking.confirmed"],
    REJECTED: t["booking.rejected"],
    CANCELLED: t["booking.cancelled"],
    COMPLETED: t["booking.completed"],
  };
  const tones = { PENDING: "orange", CONFIRMED: "green", REJECTED: "red", CANCELLED: "neutral", COMPLETED: "blue" } as const;
  return <Badge tone={tones[status]}>{labels[status]}</Badge>;
}
