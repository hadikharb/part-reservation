"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { requireUser } from "@/modules/auth/session";
import { createBooking, transitionBooking } from "./service";

const optionalCoordinate = (min: number, max: number) => z.preprocess((value) => value === "" ? undefined : value, z.coerce.number().min(min).max(max).optional());

const bookingSchema = z.object({
  serviceId: z.string().cuid(),
  scheduledAt: z.string().datetime({ offset: true }),
  address: z.string().trim().min(8).max(300),
  latitude: optionalCoordinate(-90, 90),
  longitude: optionalCoordinate(-180, 180),
  customerNote: z.string().trim().max(1500).optional(),
});

const transitionSchema = z.object({
  bookingId: z.string().cuid(),
  action: z.enum(["accept", "reject", "complete", "cancel"]),
  reason: z.string().trim().max(500).optional(),
});

export type BookingActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function createBookingAction(
  _previous: BookingActionState,
  formData: FormData,
): Promise<BookingActionState> {
  await assertSameOrigin();
  const user = await requireUser();
  if (user.role !== "CUSTOMER") {
    return { status: "error", message: "booking.unauthorized" };
  }
  const result = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) {
    return { status: "error", fieldErrors: result.error.flatten().fieldErrors };
  }
  await rateLimit("booking.create", rateLimits.booking, user.id);
  const attachmentUrls = formData.getAll("attachmentUrls").filter((value): value is string => typeof value === "string");
  try {
    const geocoded = result.data.latitude === undefined || result.data.longitude === undefined
      ? await import("@/modules/maps/provider").then(({ geocodeAddress }) => geocodeAddress(result.data.address))
      : null;
    const booking = await createBooking({
      customerId: user.id,
      serviceId: result.data.serviceId,
      scheduledAt: new Date(result.data.scheduledAt),
      address: result.data.address,
      latitude: result.data.latitude ?? geocoded?.latitude,
      longitude: result.data.longitude ?? geocoded?.longitude,
      customerNote: result.data.customerNote,
      attachmentUrls,
    });
    redirect(`/bookings/${booking.id}?created=true`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return {
      status: "error",
      message: error instanceof Error ? error.message : "common.error",
    };
  }
}

export async function transitionBookingAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireUser();
  await rateLimit("booking.transition", rateLimits.mutation, user.id);
  const result = transitionSchema.parse(Object.fromEntries(formData));
  const updated = await transitionBooking({
    bookingId: result.bookingId,
    actor: {
      id: user.id,
      role: user.role,
      providerId: user.providerProfile?.id,
    },
    action: result.action,
    reason: result.reason,
  });
  revalidatePath("/bookings");
  revalidatePath("/provider");
  revalidatePath(`/bookings/${updated.id}`);
}
