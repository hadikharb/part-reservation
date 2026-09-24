import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { sendEmail } from "@/modules/notifications/providers/email";
import { escapeHtml } from "@/modules/notifications/service";

export const runtime = "nodejs";

async function processNotifications(request: Request) {
  const authorization = request.headers.get("authorization");
  if (authorization !== `Bearer ${env.CRON_SECRET}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const pending = await db.notification.findMany({ where: { emailedAt: null, channel: "IN_APP" }, include: { user: { select: { email: true } } }, orderBy: { createdAt: "asc" }, take: 100 });
  let sent = 0;
  for (const notification of pending) {
    try { await sendEmail({ to: notification.user.email, subject: notification.title, text: notification.body, html: `<p>${escapeHtml(notification.body)}</p>` }); await db.notification.update({ where: { id: notification.id }, data: { emailedAt: new Date() } }); sent += 1; } catch { /* retry on the next scheduled run */ }
  }
  const now = new Date();
  await db.rateLimitBucket.deleteMany({ where: { resetAt: { lt: now } } });
  await db.session.deleteMany({ where: { expiresAt: { lt: now } } });
  await db.passwordResetToken.deleteMany({ where: { expiresAt: { lt: now } } });
  await db.paymentWebhookEvent.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - 90 * 86400000) } } });
  return NextResponse.json({ processed: pending.length, sent });
}

export const POST = processNotifications;
export const GET = processNotifications;
