import { z } from "zod";

export const sendMessageSchema = z
  .object({
    conversationId: z.string().cuid(),
    text: z.string().trim().max(4000).optional(),
    attachmentUrl: z
      .string()
      .startsWith("/api/files/messages/")
      .max(500)
      .optional(),
  })
  .refine((value) => Boolean(value.text || value.attachmentUrl), {
    message: "A message or image is required",
  });

export const startConversationSchema = z.object({
  providerId: z.string().cuid(),
  bookingId: z.string().cuid().optional(),
});
