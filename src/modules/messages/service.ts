import "server-only";

import { db } from "@/lib/db";
import { safeNotify } from "@/modules/notifications/service";

type Actor = {
  id: string;
  role: string;
  providerProfile?: { id: string } | null;
};

export function canAccessConversation(
  conversation: { customerId: string; providerId: string },
  actor: Actor,
) {
  return (
    actor.role === "ADMIN" ||
    conversation.customerId === actor.id ||
    actor.providerProfile?.id === conversation.providerId
  );
}

export async function getConversationForUser(conversationId: string, actor: Actor) {
  const conversation = await db.conversation.findUnique({
    where: { id: conversationId },
    include: {
      customer: { select: { id: true, name: true, avatar: true } },
      provider: {
        include: { user: { select: { id: true, name: true, avatar: true } } },
      },
      booking: {
        include: { service: { select: { name: true } } },
      },
      messages: {
        orderBy: { createdAt: "asc" },
        take: 200,
        include: { sender: { select: { id: true, name: true, avatar: true } } },
      },
    },
  });
  return conversation && canAccessConversation(conversation, actor) ? conversation : null;
}

export async function listConversations(actor: Actor) {
  return db.conversation.findMany({
    where:
      actor.role === "ADMIN"
        ? {}
        : actor.providerProfile
          ? {
              OR: [
                { customerId: actor.id },
                { providerId: actor.providerProfile.id },
              ],
            }
          : { customerId: actor.id },
    include: {
      customer: { select: { id: true, name: true, avatar: true } },
      provider: {
        include: { user: { select: { id: true, name: true, avatar: true } } },
      },
      booking: { include: { service: { select: { name: true } } } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { sender: { select: { id: true } } },
      },
      _count: { select: { messages: { where: { readAt: null, senderId: { not: actor.id } } } } },
    },
    orderBy: { lastMessageAt: "desc" },
  });
}

export async function getOrCreateConversation(input: {
  customerId: string;
  providerId: string;
  bookingId?: string;
}) {
  const customer = await db.user.findFirst({
    where: { id: input.customerId, role: "CUSTOMER" },
    select: { id: true },
  });
  if (!customer) throw new Error("Customer not found");
  const provider = await db.providerProfile.findUnique({
    where: { id: input.providerId },
    select: { id: true, userId: true },
  });
  if (!provider) throw new Error("Provider not found");
  if (input.bookingId) {
    const booking = await db.booking.findFirst({
      where: { id: input.bookingId, customerId: input.customerId, providerId: input.providerId },
      select: { id: true },
    });
    if (!booking) throw new Error("Booking not found");
  }
  const key = input.bookingId
    ? `booking:${input.bookingId}`
    : `general:${input.customerId}:${input.providerId}`;
  return db.conversation.upsert({
    where: { key },
    create: {
      key,
      customerId: input.customerId,
      providerId: input.providerId,
      bookingId: input.bookingId,
    },
    update: {},
  });
}

export async function sendMessage(input: {
  conversationId: string;
  sender: Actor;
  text?: string;
  attachmentUrl?: string;
}) {
  const conversation = await db.conversation.findUnique({
    where: { id: input.conversationId },
    include: {
      customer: { select: { id: true, name: true } },
      provider: { include: { user: { select: { id: true } } } },
    },
  });
  if (!conversation || conversation.status !== "ACTIVE" || !canAccessConversation(conversation, input.sender)) {
    throw new Error("messages.unauthorized");
  }
  if (input.attachmentUrl && !input.attachmentUrl.startsWith(`/api/files/messages/${conversation.id}/`)) {
    throw new Error("Invalid attachment");
  }
  const message = await db.$transaction(async (transaction) => {
    const created = await transaction.message.create({
      data: {
        conversationId: conversation.id,
        senderId: input.sender.id,
        kind: input.attachmentUrl ? "IMAGE" : "TEXT",
        text: input.text,
        attachmentUrl: input.attachmentUrl,
      },
    });
    await transaction.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: created.createdAt },
    });
    return created;
  });
  const recipientId = input.sender.providerProfile?.id === conversation.providerId
    ? conversation.customerId
    : conversation.provider.userId;
  const senderName = input.sender.role === "PROVIDER" ? "Provider" : "Customer";
  await safeNotify({
    userId: recipientId,
    type: "MESSAGE",
    title: `New message from ${senderName}`,
    body: input.text?.slice(0, 120) ?? "Sent an image",
    data: { conversationId: conversation.id, url: `/messages/${conversation.id}` },
  });
  return message;
}

export async function markConversationRead(conversationId: string, actor: Actor) {
  const conversation = await db.conversation.findUnique({
    where: { id: conversationId },
    select: { customerId: true, providerId: true },
  });
  if (!conversation || !canAccessConversation(conversation, actor)) {
    throw new Error("Not authorized");
  }
  await db.message.updateMany({
    where: { conversationId, senderId: { not: actor.id }, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function getMessagesSince(conversationId: string, actor: Actor, since?: Date) {
  await getConversationForUser(conversationId, actor);
  return db.message.findMany({
    where: { conversationId, ...(since ? { createdAt: { gt: since } } : {}) },
    orderBy: { createdAt: "asc" },
    take: 100,
    include: { sender: { select: { id: true, name: true, avatar: true } } },
  });
}
