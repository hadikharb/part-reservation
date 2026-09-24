import "server-only";

import { Prisma, type BookingStatus } from "@prisma/client";

import { platformConfig } from "@/config/platform";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { trackEvent } from "@/modules/analytics/service";
import { safeNotify } from "@/modules/notifications/service";

type DayName = "SUNDAY" | "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY";

export function zonedParts(value: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const weekdayMap: Record<string, DayName> = {
    Sun: "SUNDAY",
    Mon: "MONDAY",
    Tue: "TUESDAY",
    Wed: "WEDNESDAY",
    Thu: "THURSDAY",
    Fri: "FRIDAY",
    Sat: "SATURDAY",
  };
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    weekday: weekdayMap[get("weekday")],
  };
}

function offsetMinutes(date: Date, timeZone: string) {
  const value = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "longOffset",
  })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value;
  if (!value || value === "GMT") return 0;
  const match = value.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!match) return 0;
  return (match[1] === "+" ? 1 : -1) * (Number(match[2]) * 60 + Number(match[3] ?? 0));
}

export function zonedDateToUtc(
  date: string,
  hour: number,
  minute: number,
  timeZone = platformConfig.defaultTimezone,
) {
  const [year, month, day] = date.split("-").map(Number);
  const guess = new Date(Date.UTC(year, month - 1, day, hour, minute));
  return new Date(guess.getTime() - offsetMinutes(guess, timeZone) * 60_000);
}

export function dayBounds(date: string, timeZone = platformConfig.defaultTimezone) {
  const start = zonedDateToUtc(date, 0, 0, timeZone);
  const nextDate = new Date(`${date}T00:00:00Z`);
  nextDate.setUTCDate(nextDate.getUTCDate() + 1);
  const end = zonedDateToUtc(
    `${nextDate.getUTCFullYear()}-${String(nextDate.getUTCMonth() + 1).padStart(2, "0")}-${String(nextDate.getUTCDate()).padStart(2, "0")}`,
    0,
    0,
    timeZone,
  );
  return { start, end };
}

export async function getBookingService(serviceId: string) {
  return db.service.findUnique({
    where: { id: serviceId, active: true },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      provider: {
        include: {
          user: { select: { name: true, avatar: true, city: true } },
          availability: { where: { isActive: true } },
        },
      },
    },
  });
}

export async function getAvailableSlots(serviceId: string, date: string) {
  const service = await getBookingService(serviceId);
  if (!service) return [];
  const { start, end } = dayBounds(date, service.provider.availability[0]?.timezone ?? platformConfig.defaultTimezone);
  const weekday = zonedParts(start, service.provider.availability[0]?.timezone ?? platformConfig.defaultTimezone).weekday;
  const windows = service.provider.availability
    .filter((availability) => availability.dayOfWeek === weekday)
    .sort((a, b) => a.startMinute - b.startMinute);
  if (!windows.length) return [];

  const conflicts = await db.booking.findMany({
    where: {
      providerId: service.providerId,
      status: { in: ["PENDING", "CONFIRMED"] },
      scheduledAt: { lt: end },
      endsAt: { gt: start },
    },
    select: { scheduledAt: true, endsAt: true },
  });
  const slots: string[] = [];
  for (const window of windows) {
    for (let minute = window.startMinute; minute + service.durationMinutes <= window.endMinute; minute += 30) {
      const scheduledAt = zonedDateToUtc(
        date,
        Math.floor(minute / 60),
        minute % 60,
        window.timezone,
      );
      const endsAt = new Date(scheduledAt.getTime() + service.durationMinutes * 60_000);
      if (scheduledAt <= new Date()) continue;
      if (conflicts.some((booking) => booking.scheduledAt < endsAt && booking.endsAt > scheduledAt)) continue;
      slots.push(scheduledAt.toISOString());
    }
  }
  return slots;
}

export async function quoteBooking(serviceId: string) {
  const service = await db.service.findFirst({
    where: { id: serviceId, active: true },
    select: { priceFrom: true },
  });
  if (!service) throw new Error("Service not found");
  const price = new Prisma.Decimal(service.priceFrom);
  const fee = price.mul(platformConfig.platformFeePercent).div(100);
  return { price, platformFee: fee, total: price.add(fee) };
}

type CreateBookingInput = {
  customerId: string;
  serviceId: string;
  scheduledAt: Date;
  address: string;
  latitude?: number;
  longitude?: number;
  customerNote?: string;
  attachmentUrls: string[];
};

async function createBookingTransaction(input: CreateBookingInput) {
  return db.$transaction(
    async (transaction) => {
      const user = await transaction.user.findUnique({
        where: { id: input.customerId },
        select: { id: true, role: true, name: true },
      });
      if (!user || user.role !== "CUSTOMER") throw new Error("CUSTOMER_REQUIRED");
      const service = await transaction.service.findUnique({
        where: { id: input.serviceId },
        include: {
          provider: {
            include: {
              availability: { where: { isActive: true } },
            },
          },
        },
      });
      if (!service?.active || !service.provider.isAvailable) throw new Error("SERVICE_UNAVAILABLE");
      const timezone = service.provider.availability[0]?.timezone ?? platformConfig.defaultTimezone;
      const local = zonedParts(input.scheduledAt, timezone);
      const minuteOfDay = local.hour * 60 + local.minute;
      const fitsAvailability = service.provider.availability.some(
        (window) =>
          window.dayOfWeek === local.weekday &&
          minuteOfDay >= window.startMinute &&
          minuteOfDay + service.durationMinutes <= window.endMinute,
      );
      if (!fitsAvailability) throw new Error("INVALID_SLOT");
      const endsAt = new Date(input.scheduledAt.getTime() + service.durationMinutes * 60_000);
      const conflict = await transaction.booking.findFirst({
        where: {
          providerId: service.providerId,
          status: { in: ["PENDING", "CONFIRMED"] },
          scheduledAt: { lt: endsAt },
          endsAt: { gt: input.scheduledAt },
        },
        select: { id: true },
      });
      if (conflict) throw new Error("INVALID_SLOT");

      const price = new Prisma.Decimal(service.priceFrom);
      const platformFee = price.mul(platformConfig.platformFeePercent).div(100);
      const total = price.add(platformFee);
      const booking = await transaction.booking.create({
        data: {
          customerId: input.customerId,
          providerId: service.providerId,
          serviceId: service.id,
          scheduledAt: input.scheduledAt,
          endsAt,
          address: input.address,
          latitude: input.latitude,
          longitude: input.longitude,
          customerNote: input.customerNote,
          attachmentUrls: input.attachmentUrls,
          price,
          platformFee,
          total,
        },
      });
      await transaction.conversation.create({
        data: {
          key: `booking:${booking.id}`,
          customerId: input.customerId,
          providerId: service.providerId,
          bookingId: booking.id,
        },
      });
      return { booking, providerUserId: service.provider.userId, providerName: service.provider.businessName };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function createBooking(input: CreateBookingInput) {
  if (Number.isNaN(input.scheduledAt.getTime())) throw new Error("INVALID_SLOT");
  if (
    input.scheduledAt.getTime() <
    Date.now() + platformConfig.bookingLeadMinutes * 60_000
  ) {
    throw new Error("INVALID_SLOT");
  }
  if (
    input.scheduledAt.getTime() >
    Date.now() + platformConfig.maxBookingDaysAhead * 86400_000
  ) {
    throw new Error("INVALID_DATE");
  }
  if (
    input.attachmentUrls.length > 3 ||
    input.attachmentUrls.some((url) => !url.startsWith(`/api/files/bookings/${input.customerId}/`))
  ) {
    throw new Error("INVALID_ATTACHMENT");
  }

  let result: Awaited<ReturnType<typeof createBookingTransaction>> | undefined;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      result = await createBookingTransaction(input);
      break;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2034" || error.code === "P2002" || error.code === "P2004") &&
        attempt < 2
      ) {
        continue;
      }
      if (error instanceof Error && error.message === "INVALID_SLOT") {
        throw new Error("booking.invalidSlot");
      }
      throw error;
    }
  }
  if (!result) throw new Error("booking.invalidSlot");

  trackEvent(
    "booking_requested",
    { serviceId: input.serviceId, total: result.booking.total.toString() },
    { userId: input.customerId, providerId: result.booking.providerId },
  );
  await safeNotify({
    userId: result.providerUserId,
    type: "BOOKING",
    title: "New booking request",
    body: `${result.providerName} has a new service request to review.`,
    data: { bookingId: result.booking.id, url: `/bookings/${result.booking.id}` },
  });
  return result.booking;
}

export async function getCustomerBookings(customerId: string) {
  return db.booking.findMany({
    where: { customerId },
    include: {
      service: { include: { category: true } },
      provider: { include: { user: { select: { name: true, avatar: true } } } },
      review: { select: { id: true, rating: true } },
    },
    orderBy: { scheduledAt: "desc" },
  });
}

export async function getBookingForParticipant(bookingId: string, user: { id: string; role: string; providerProfile?: { id: string } | null }) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: {
      service: { include: { category: true, images: true } },
      provider: { include: { user: { select: { id: true, name: true, avatar: true, phone: true } } } },
      customer: { select: { id: true, name: true, avatar: true, phone: true } },
      conversation: { select: { id: true } },
      review: true,
    },
  });
  if (!booking) return null;
  const allowed =
    user.role === "ADMIN" ||
    booking.customerId === user.id ||
    user.providerProfile?.id === booking.providerId;
  return allowed ? booking : null;
}

export async function transitionBooking(input: {
  bookingId: string;
  actor: { id: string; role: string; providerId?: string };
  action: "accept" | "reject" | "complete" | "cancel";
  reason?: string;
}) {
  const booking = await db.booking.findUnique({
    where: { id: input.bookingId },
    include: { provider: { include: { user: true } }, service: true, customer: true },
  });
  if (!booking) throw new Error("Booking not found");
  const isProvider = input.actor.providerId === booking.providerId;
  const isCustomer = input.actor.id === booking.customerId;
  const isAdmin = input.actor.role === "ADMIN";
  if (input.action === "cancel" ? !(isProvider || isCustomer || isAdmin) : !(isProvider || isAdmin)) {
    throw new Error("Not authorized");
  }
  const transitions: { from: BookingStatus[]; to: BookingStatus } = {
    accept: { from: ["PENDING"] as BookingStatus[], to: "CONFIRMED" as BookingStatus },
    reject: { from: ["PENDING", "CONFIRMED"] as BookingStatus[], to: "REJECTED" as BookingStatus },
    complete: { from: ["CONFIRMED"] as BookingStatus[], to: "COMPLETED" as BookingStatus },
    cancel: { from: ["PENDING", "CONFIRMED"] as BookingStatus[], to: "CANCELLED" as BookingStatus },
  }[input.action];
  if (!transitions.from.includes(booking.status)) throw new Error("Invalid booking transition");
  const updated = await db.$transaction(async (transaction) => {
    const changed = await transaction.booking.updateMany({
      where: { id: booking.id, status: { in: transitions.from } },
      data: {
        status: transitions.to,
        rejectionReason: input.action === "reject" ? input.reason ?? "Provider declined" : null,
      },
    });
    if (changed.count !== 1) throw new Error("Invalid booking transition");
    if (input.action === "complete") {
      await transaction.providerProfile.update({
        where: { id: booking.providerId },
        data: { completedJobs: { increment: 1 } },
      });
    }
    return transaction.booking.findUniqueOrThrow({ where: { id: booking.id } });
  });
  if (input.action === "complete") {
    trackEvent("booking_completed", undefined, {
      userId: booking.customerId,
      providerId: booking.providerId,
    });
  }
  const recipientId = isProvider ? booking.customerId : booking.provider.userId;
  await safeNotify({
    userId: recipientId,
    type: "BOOKING",
    title: `Booking ${updated.status.toLowerCase()}`,
    body: `${booking.service.name} · ${updated.status.toLowerCase()}`,
    data: { bookingId: updated.id, url: `/bookings/${updated.id}` },
  });
  return updated;
}

export function safeBookingError(error: unknown) {
  logger.error("booking.transition", error);
  return error instanceof Error ? error.message : "common.error";
}
