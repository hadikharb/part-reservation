import "server-only";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export interface EmailProvider {
  send(message: EmailMessage): Promise<{ id: string }>;
}

class ConsoleEmailProvider implements EmailProvider {
  async send(message: EmailMessage) {
    if (env.NODE_ENV === "production") {
      throw new Error("A production email provider must be configured");
    }
    logger.info("notification.email.console", {
      to: message.to,
      subject: message.subject,
    });
    return { id: `console_${crypto.randomUUID()}` };
  }
}

class ResendEmailProvider implements EmailProvider {
  async send(message: EmailMessage) {
    if (!env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is required for the Resend email provider");
    }
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
    });
    if (!response.ok) {
      throw new Error(`Email provider returned ${response.status}`);
    }
    const result = (await response.json()) as { id: string };
    return { id: result.id };
  }
}

const provider: EmailProvider =
  env.EMAIL_PROVIDER === "resend"
    ? new ResendEmailProvider()
    : new ConsoleEmailProvider();

export function sendEmail(message: EmailMessage) {
  return provider.send(message);
}
