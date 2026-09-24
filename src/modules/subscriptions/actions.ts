"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { requireProvider } from "@/modules/auth/session";
import { activateMockPayment, cancelSubscription, createSubscriptionCheckout } from "./service";

const planSchema = z.enum(["PRO_MONTHLY", "PRO_YEARLY"]);
const paymentSchema = z.object({ paymentId: z.string().cuid() });
const subscriptionSchema = z.object({ subscriptionId: z.string().cuid() });

export async function startSubscriptionAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/subscription");
  await rateLimit("subscription.start", rateLimits.mutation, user.id);
  const plan = planSchema.parse(formData.get("plan"));
  const result = await createSubscriptionCheckout({
    userId: user.id,
    providerId: user.provider.id,
    plan,
  });
  redirect(result.checkoutUrl);
}

export async function activateMockPaymentAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/checkout/mock");
  await rateLimit("subscription.activate", rateLimits.mutation, user.id);
  const { paymentId } = paymentSchema.parse(Object.fromEntries(formData));
  await activateMockPayment(paymentId, user.id);
  redirect("/provider/subscription?status=active");
}

export async function cancelSubscriptionAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/subscription");
  await rateLimit("subscription.cancel", rateLimits.mutation, user.id);
  const { subscriptionId } = subscriptionSchema.parse(Object.fromEntries(formData));
  await cancelSubscription(subscriptionId, user.id);
  redirect("/provider/subscription?status=cancelled");
}
