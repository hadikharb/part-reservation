import "server-only";

import type { Prisma, SubscriptionPlan } from "@prisma/client";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { platformConfig } from "@/config/platform";
import { payments } from "@/modules/payments/provider";

export async function createSubscriptionCheckout(input: {
  userId: string;
  providerId: string;
  plan: SubscriptionPlan;
}) {
  const provider = await db.providerProfile.findUnique({
    where: { id: input.providerId },
    include: { user: { select: { email: true } } },
  });
  if (!provider || provider.userId !== input.userId) {
    throw new Error("Provider not found");
  }

  const plan = platformConfig.plans[input.plan];
  const subscription = await db.subscription.create({
    data: { userId: input.userId, providerId: input.providerId, plan: input.plan },
  });
  const payment = await db.payment.create({
    data: {
      userId: input.userId,
      subscriptionId: subscription.id,
      provider: payments().name,
      idempotencyKey: crypto.randomUUID(),
      kind: "SUBSCRIPTION",
      amount: plan.price,
      currency: platformConfig.defaultCurrency,
      metadata: { plan: input.plan },
    },
  });
  const checkout = await payments().createCheckout({
    reference: payment.id,
    amount: plan.price,
    currency: platformConfig.defaultCurrency,
    customerEmail: provider.user.email,
    successUrl: `${env.APP_URL}/checkout/mock?payment=${payment.id}&status=success`,
    cancelUrl: `${env.APP_URL}/provider/subscription?status=cancelled`,
    metadata: { subscriptionId: subscription.id, providerId: input.providerId, plan: input.plan },
  });
  await db.payment.update({
    where: { id: payment.id },
    data: { providerPaymentId: checkout.providerPaymentId },
  });
  return { subscription, payment, checkoutUrl: checkout.checkoutUrl };
}

export async function activateMockPayment(paymentId: string, userId: string) {
  if (payments().name !== "mock" || env.NODE_ENV === "production") {
    throw new Error("This payment cannot be activated");
  }
  const payment = await db.payment.findFirst({
    where: { id: paymentId, userId, kind: "SUBSCRIPTION" },
    include: { subscription: true },
  });
  if (!payment?.subscription) throw new Error("Payment not found");
  if (payment.status === "SUCCEEDED") return payment.subscription;

  const now = new Date();
  const periodEnd = new Date(now);
  if (payment.subscription.plan === "PRO_YEARLY") {
    periodEnd.setUTCFullYear(periodEnd.getUTCFullYear() + 1);
  } else {
    periodEnd.setUTCMonth(periodEnd.getUTCMonth() + 1);
  }

  const subscriptionRecord = payment.subscription;
  const subscriptionId = payment.subscriptionId;
  if (!subscriptionRecord || !subscriptionId) throw new Error("Subscription not found");
  const subscription = await db.$transaction(async (transaction) => {
    await transaction.payment.update({
      where: { id: payment.id },
      data: { status: "SUCCEEDED" },
    });
    const updated = await transaction.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: "ACTIVE",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      },
    });
    await transaction.providerProfile.update({
      where: { id: subscriptionRecord.providerId },
      data: { searchPriority: platformConfig.proSearchPriority },
    });
    return updated;
  });
  return subscription;
}

export async function cancelSubscription(subscriptionId: string, userId: string) {
  const subscription = await db.subscription.findFirst({
    where: { id: subscriptionId, userId },
  });
  if (!subscription) throw new Error("Subscription not found");
  return db.$transaction(async (transaction) => {
    const updated = await transaction.subscription.update({
      where: { id: subscription.id },
      data: { cancelAtPeriodEnd: true, status: "CANCELED" },
    });
    await transaction.providerProfile.update({
      where: { id: subscription.providerId },
      data: { searchPriority: 0 },
    });
    return updated;
  });
}

export async function processPaymentWebhook(rawBody: string, signature: string | null) {
  const event = payments().verifyWebhook(rawBody, signature);
  const providerName = payments().name;
  const webhook = await db.paymentWebhookEvent.upsert({
    where: { provider_eventId: { provider: providerName, eventId: event.id } },
    create: {
      provider: providerName,
      eventId: event.id,
      type: event.type,
      payload: event as unknown as Prisma.InputJsonValue,
    },
    update: {},
  });
  if (webhook.processedAt) return { received: true, duplicate: true };

  let duplicate = false;
  try {
    await db.$transaction(async (transaction) => {
      const claimed = await transaction.paymentWebhookEvent.updateMany({
        where: { id: webhook.id, processedAt: null },
        data: { processedAt: new Date() },
      });
      if (claimed.count !== 1) { duplicate = true; return; }
      const payment = await transaction.payment.findUnique({ where: { id: event.reference } });
      if (!payment || payment.providerPaymentId !== event.providerPaymentId) {
        throw new Error("Unknown payment reference");
      }
      if (event.type === "payment.succeeded") {
        const now = new Date();
        const periodEnd = new Date(now);
        if (payment.metadata && typeof payment.metadata === "object") {
          const plan = (payment.metadata as Prisma.JsonObject).plan;
          if (plan === "PRO_YEARLY") periodEnd.setUTCFullYear(periodEnd.getUTCFullYear() + 1);
          else periodEnd.setUTCMonth(periodEnd.getUTCMonth() + 1);
        }
        await transaction.payment.update({ where: { id: payment.id }, data: { status: "SUCCEEDED" } });
        if (payment.subscriptionId) {
          const subscription = await transaction.subscription.update({
            where: { id: payment.subscriptionId },
            data: { status: "ACTIVE", providerSubscriptionId: event.providerPaymentId, currentPeriodStart: now, currentPeriodEnd: periodEnd },
          });
          await transaction.providerProfile.update({ where: { id: subscription.providerId }, data: { searchPriority: platformConfig.proSearchPriority } });
        }
      } else if (event.type === "payment.failed") {
        await transaction.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
      } else if (event.type === "refund.succeeded") {
        await transaction.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED" } });
        if (payment.subscriptionId) {
          const subscription = await transaction.subscription.update({ where: { id: payment.subscriptionId }, data: { status: "CANCELED" } });
          await transaction.providerProfile.update({ where: { id: subscription.providerId }, data: { searchPriority: 0 } });
        }
      }
    });
  } catch (error) {
    await db.paymentWebhookEvent.updateMany({ where: { id: webhook.id }, data: { processedAt: null } });
    throw error;
  }
  return { received: true, duplicate };
}

export function safePaymentError(error: unknown) {
  logger.error("subscriptions.payment", error);
  return "Payment could not be processed";
}
