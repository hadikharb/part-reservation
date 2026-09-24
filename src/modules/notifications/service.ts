import "server-only";

import type { NotificationType, Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { sendEmail } from "./providers/email";
import { sendPush } from "./providers/push";

type NotificationInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Prisma.InputJsonValue;
  email?: boolean;
  push?: boolean;
};

export function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character);
}

export async function notify(input: NotificationInput) {
  const notification = await db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      data: input.data,
    },
  });

  const user = await db.user.findUnique({
    where: { id: input.userId },
    select: {
      email: true,
      pushSubscriptions: {
        select: { endpoint: true, p256dh: true, auth: true },
      },
    },
  });
  if (!user) return notification;

  if (input.email !== false) {
    try {
      await sendEmail({
        to: user.email,
        subject: input.title,
        text: input.body,
        html: `<p>${escapeHtml(input.body)}</p>`,
      });
      await db.notification.update({
        where: { id: notification.id },
        data: { emailedAt: new Date() },
      });
    } catch (error) {
      logger.error("notification.email", error, { notificationId: notification.id });
    }
  }

  if (input.push && user.pushSubscriptions.length) {
    const results = await Promise.allSettled(
      user.pushSubscriptions.map((subscription) =>
        sendPush(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          {
            title: input.title,
            body: input.body,
            url: typeof input.data === "object" && input.data && "url" in input.data
              ? String(input.data.url)
              : "/notifications",
          },
        ),
      ),
    );
    const delivered = results.some((result) => result.status === "fulfilled");
    if (delivered) {
      await db.notification.update({
        where: { id: notification.id },
        data: { pushedAt: new Date() },
      });
    }
  }

  return notification;
}

export async function safeNotify(input: NotificationInput) {
  try {
    return await notify(input);
  } catch (error) {
    logger.error("notification.create", error, { userId: input.userId, type: input.type });
    return null;
  }
}

export async function getUnreadNotificationCount(userId: string) {
  return db.notification.count({ where: { userId, readAt: null } });
}

export async function markNotificationsRead(userId: string) {
  await db.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}

export function buildAppUrl(path: string) {
  return new URL(path, env.APP_URL).toString();
}
