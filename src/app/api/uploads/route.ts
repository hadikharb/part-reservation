import { NextResponse } from "next/server";
import { z } from "zod";

import { apiErrorResponse, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { requireApiUser } from "@/modules/auth/session";
import { storage } from "@/modules/storage";
import { getConversationForUser } from "@/modules/messages/service";

export const runtime = "nodejs";

const uploadSchema = z.object({
  scope: z.enum(["avatars", "providers", "services", "bookings", "reviews", "messages", "verifications"]),
  resourceId: z.string().cuid().optional(),
});

export async function POST(request: Request) {
  try {
    await assertSameOrigin();
    const user = await requireApiUser();
    await rateLimit("upload.file", rateLimits.upload, user.id);
    const formData = await request.formData();
    const file = formData.get("file");
    const values = uploadSchema.parse({ scope: formData.get("scope"), resourceId: formData.get("resourceId") || undefined });
    if (!(file instanceof File)) throw new ApiError(422, "A file is required", "FILE_REQUIRED");
    if (file.size > 5 * 1024 * 1024) throw new ApiError(413, "File is too large", "FILE_TOO_LARGE");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new ApiError(415, "Unsupported image type", "UNSUPPORTED_FILE");
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.byteLength === 0) throw new ApiError(422, "File is empty", "FILE_EMPTY");
    const validSignature =
      (file.type === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
      (file.type === "image/png" && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      (file.type === "image/webp" && bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP");
    if (!validSignature) throw new ApiError(415, "File content does not match its type", "INVALID_FILE_CONTENT");

    let resourceId: string | undefined;
    if (values.scope === "bookings" || values.scope === "verifications" || values.scope === "avatars") resourceId = user.id;
    if (values.scope === "messages") {
      if (!values.resourceId) throw new ApiError(422, "Conversation is required", "CONVERSATION_REQUIRED");
      const conversation = await getConversationForUser(values.resourceId, { id: user.id, role: user.role, providerProfile: user.providerProfile });
      if (!conversation) throw new ApiError(403, "Conversation access denied", "FORBIDDEN");
      resourceId = values.resourceId;
    }
    if (values.scope === "reviews") {
      if (!values.resourceId) throw new ApiError(422, "Booking is required", "BOOKING_REQUIRED");
      const booking = await db.booking.findFirst({ where: { id: values.resourceId, customerId: user.id, status: "COMPLETED" }, select: { id: true } });
      if (!booking) throw new ApiError(403, "Only completed bookings can add review images", "FORBIDDEN");
      resourceId = values.resourceId;
    }
    if (values.scope === "providers") resourceId = user.providerProfile?.id ?? user.id;
    if (values.scope === "services") {
      if (!values.resourceId) throw new ApiError(422, "Service is required", "SERVICE_REQUIRED");
      const service = await db.service.findFirst({ where: { id: values.resourceId, provider: { userId: user.id } }, select: { id: true } });
      if (!service) throw new ApiError(403, "Service access denied", "FORBIDDEN");
      resourceId = values.resourceId;
    }

    const extension = file.type === "image/png" ? ".png" : file.type === "image/webp" ? ".webp" : ".jpg";
    const object = await storage().put({ scope: values.scope, ownerId: user.id, resourceId, bytes, contentType: file.type, extension });
    return NextResponse.json(object, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
