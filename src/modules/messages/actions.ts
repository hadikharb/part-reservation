"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { requireUser } from "@/modules/auth/session";
import { getOrCreateConversation, sendMessage } from "./service";
import { sendMessageSchema, startConversationSchema } from "./schemas";

export async function startConversationAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireUser();
  if (user.role !== "CUSTOMER") redirect("/messages");
  const values = startConversationSchema.parse(Object.fromEntries(formData));
  const conversation = await getOrCreateConversation({
    customerId: user.id,
    providerId: values.providerId,
    bookingId: values.bookingId,
  });
  redirect(`/messages/${conversation.id}`);
}

export async function sendMessageAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireUser("/messages");
  await rateLimit("message.send", rateLimits.message, user.id);
  const values = sendMessageSchema.parse(Object.fromEntries(formData));
  await sendMessage({
    conversationId: values.conversationId,
    sender: {
      id: user.id,
      role: user.role,
      providerProfile: user.providerProfile,
    },
    text: values.text,
    attachmentUrl: values.attachmentUrl,
  });
  revalidatePath(`/messages/${values.conversationId}`);
}
