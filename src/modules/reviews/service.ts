import "server-only";

import { Prisma } from "@prisma/client";
import { z } from "zod";

import { db } from "@/lib/db";
import { safeNotify } from "@/modules/notifications/service";

export const reviewSchema = z.object({
  bookingId: z.string().cuid(),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().min(10).max(1500),
});

export async function createReview(input: {
  customerId: string;
  bookingId: string;
  rating: number;
  text: string;
  imageUrls: string[];
}) {
  if (
    input.imageUrls.length > 4 ||
    input.imageUrls.some((url) => !url.startsWith(`/api/files/reviews/${input.bookingId}/`))
  ) {
    throw new Error("Invalid review image");
  }
  const result = await db.$transaction(
    async (transaction) => {
      const booking = await transaction.booking.findFirst({
        where: { id: input.bookingId, customerId: input.customerId, status: "COMPLETED" },
        include: { review: { select: { id: true } } },
      });
      if (!booking) throw new Error("review.onlyCompleted");
      if (booking.review) throw new Error("A review already exists for this booking");
      const review = await transaction.review.create({
        data: {
          bookingId: booking.id,
          customerId: input.customerId,
          providerId: booking.providerId,
          serviceId: booking.serviceId,
          rating: input.rating,
          text: input.text,
          images: input.imageUrls,
        },
      });
      const aggregate = await transaction.review.aggregate({
        where: { providerId: booking.providerId, status: "PUBLISHED" },
        _avg: { rating: true },
        _count: true,
      });
      await transaction.providerProfile.update({
        where: { id: booking.providerId },
        data: {
          rating: new Prisma.Decimal(aggregate._avg.rating ?? 0).toDecimalPlaces(2),
          reviewCount: aggregate._count,
        },
      });
      return { review, providerId: booking.providerId };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  await safeNotify({
    userId: (await db.providerProfile.findUnique({ where: { id: result.providerId }, select: { userId: true } }))!.userId,
    type: "REVIEW",
    title: "You received a new review",
    body: `${input.rating}/5 · ${input.text.slice(0, 100)}`,
    data: { providerId: result.providerId, url: "/provider" },
  });
  return result.review;
}

export async function moderateReview(input: {
  reviewId: string;
  status: "PUBLISHED" | "REJECTED";
  adminId: string;
}) {
  return db.$transaction(async (transaction) => {
    const review = await transaction.review.update({
      where: { id: input.reviewId },
      data: { status: input.status },
    });
    const aggregate = await transaction.review.aggregate({
      where: { providerId: review.providerId, status: "PUBLISHED" },
      _avg: { rating: true },
      _count: true,
    });
    await transaction.providerProfile.update({
      where: { id: review.providerId },
      data: {
        rating: new Prisma.Decimal(aggregate._avg.rating ?? 0).toDecimalPlaces(2),
        reviewCount: aggregate._count,
      },
    });
    await transaction.adminAction.create({
      data: {
        adminId: input.adminId,
        action: `REVIEW_${input.status}`,
        entityType: "Review",
        entityId: review.id,
      },
    });
    return review;
  });
}
