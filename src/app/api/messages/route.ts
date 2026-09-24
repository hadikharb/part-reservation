import { NextResponse } from "next/server";

import { apiErrorResponse, ApiError } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { getCurrentUser } from "@/modules/auth/session";
import { getMessagesSince, markConversationRead } from "@/modules/messages/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new ApiError(401, "Authentication required", "UNAUTHENTICATED");
    const url = new URL(request.url);
    const conversationId = url.searchParams.get("conversationId");
    if (!conversationId) throw new ApiError(422, "Conversation is required", "VALIDATION_ERROR");
    const sinceValue = url.searchParams.get("since");
    const since = sinceValue ? new Date(sinceValue) : undefined;
    if (since && Number.isNaN(since.getTime())) throw new ApiError(422, "Invalid since date", "VALIDATION_ERROR");
    await rateLimit("messages.poll", { limit: 120, windowSeconds: 60 }, user.id);
    const messages = await getMessagesSince(conversationId, { id: user.id, role: user.role, providerProfile: user.providerProfile }, since);
    await markConversationRead(conversationId, { id: user.id, role: user.role, providerProfile: user.providerProfile });
    return NextResponse.json({ messages });
  } catch (error) { return apiErrorResponse(error); }
}
