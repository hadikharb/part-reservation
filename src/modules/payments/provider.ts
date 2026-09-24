import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "@/lib/env";

export type CheckoutInput = {
  reference: string;
  amount: number;
  currency: string;
  successUrl: string;
  cancelUrl: string;
  customerEmail: string;
  metadata: Record<string, string>;
};

export type CheckoutResult = {
  providerPaymentId: string;
  checkoutUrl: string;
};

export type RefundInput = {
  providerPaymentId: string;
  amount?: number;
  reason?: string;
};

export type WebhookEvent = {
  id: string;
  type: "payment.succeeded" | "payment.failed" | "refund.succeeded";
  reference: string;
  providerPaymentId: string;
};

export interface PaymentProvider {
  readonly name: string;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  refund(input: RefundInput): Promise<{ id: string }>;
  verifyWebhook(rawBody: string, signature: string | null): WebhookEvent;
}

class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock";

  async createCheckout(input: CheckoutInput) {
    if (env.NODE_ENV === "production") {
      throw new Error("Mock payments are disabled in production");
    }
    const providerPaymentId = `mock_${crypto.randomUUID()}`;
    const checkoutUrl = new URL("/checkout/mock", env.APP_URL);
    checkoutUrl.searchParams.set("payment", input.reference);
    return { providerPaymentId, checkoutUrl: checkoutUrl.toString() };
  }

  async refund(input: RefundInput) {
    return { id: `mock_refund_${input.providerPaymentId}` };
  }

  verifyWebhook(rawBody: string, signature: string | null): WebhookEvent {
    const payload = JSON.parse(rawBody) as WebhookEvent;
    if (env.PAYMENT_WEBHOOK_SECRET && signature) {
      const expected = createHmac("sha256", env.PAYMENT_WEBHOOK_SECRET)
        .update(rawBody)
        .digest("hex");
      const left = Buffer.from(expected);
      const right = Buffer.from(signature);
      if (left.length !== right.length || !timingSafeEqual(left, right)) {
        throw new Error("Invalid payment webhook signature");
      }
    } else if (env.NODE_ENV === "production") {
      throw new Error("Payment webhook signature is required");
    }
    return payload;
  }
}

class GenericHostedPaymentProvider implements PaymentProvider {
  readonly name = "generic";

  private config() {
    if (!env.PAYMENT_API_BASE_URL || !env.PAYMENT_API_KEY) {
      throw new Error("PAYMENT_API_BASE_URL and PAYMENT_API_KEY are required");
    }
    return { baseUrl: env.PAYMENT_API_BASE_URL.replace(/\/$/, ""), apiKey: env.PAYMENT_API_KEY };
  }

  async createCheckout(input: CheckoutInput) {
    const config = this.config();
    const response = await fetch(`${config.baseUrl}/checkout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        reference: input.reference,
        amount: input.amount,
        currency: input.currency,
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        customer_email: input.customerEmail,
        metadata: input.metadata,
      }),
    });
    if (!response.ok) throw new Error(`Payment provider returned ${response.status}`);
    const result = (await response.json()) as { id: string; checkout_url: string };
    return { providerPaymentId: result.id, checkoutUrl: result.checkout_url };
  }

  async refund(input: RefundInput) {
    const config = this.config();
    const response = await fetch(`${config.baseUrl}/refunds`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ payment_id: input.providerPaymentId, amount: input.amount, reason: input.reason }),
    });
    if (!response.ok) throw new Error(`Payment provider returned ${response.status}`);
    return (await response.json()) as { id: string };
  }

  verifyWebhook(rawBody: string, signature: string | null): WebhookEvent {
    if (!env.PAYMENT_WEBHOOK_SECRET || !signature) throw new Error("Payment webhook signature is required");
    const expected = createHmac("sha256", env.PAYMENT_WEBHOOK_SECRET).update(rawBody).digest("hex");
    const left = Buffer.from(expected);
    const right = Buffer.from(signature);
    if (left.length !== right.length || !timingSafeEqual(left, right)) throw new Error("Invalid payment webhook signature");
    return JSON.parse(rawBody) as WebhookEvent;
  }
}

let provider: PaymentProvider | undefined;

export function paymentProvider(): PaymentProvider {
  provider ??= env.PAYMENT_PROVIDER === "generic" ? new GenericHostedPaymentProvider() : new MockPaymentProvider();
  return provider;
}

export function payments() {
  return paymentProvider();
}
