import { NextResponse } from "next/server";

import { apiErrorResponse, ApiError } from "@/lib/api";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { requireApiUser } from "@/modules/auth/session";
import { maps } from "@/modules/maps/provider";

export async function POST(request: Request) {
  try {
    const user = await requireApiUser(); await rateLimit("maps.geocode", rateLimits.search, user.id);
    const body = (await request.json()) as { address?: string };
    if (!body.address || body.address.length > 300) throw new ApiError(422, "A valid address is required", "VALIDATION_ERROR");
    const result = await maps().geocode(body.address, "tn");
    return NextResponse.json({ result });
  } catch (error) { return apiErrorResponse(error); }
}
