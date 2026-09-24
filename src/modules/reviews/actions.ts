"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { requireUser } from "@/modules/auth/session";
import { createReview, reviewSchema } from "./service";

export type ReviewActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function createReviewAction(
  _previous: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  await assertSameOrigin();
  const user = await requireUser();
  if (user.role !== "CUSTOMER") redirect("/bookings");
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  await rateLimit("review.create", rateLimits.mutation, user.id);
  const imageUrls = formData.getAll("imageUrls").filter((value): value is string => typeof value === "string");
  try {
    const review = await createReview({
      customerId: user.id,
      bookingId: parsed.data.bookingId,
      rating: parsed.data.rating,
      text: parsed.data.text,
      imageUrls,
    });
    revalidatePath(`/bookings/${review.bookingId}`);
    redirect(`/bookings/${review.bookingId}?reviewed=true`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return { status: "error", message: error instanceof Error ? error.message : "common.error" };
  }
}
