import { NextResponse } from "next/server";

import { apiErrorResponse, ApiError } from "@/lib/api";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { getAvailableSlots } from "@/modules/bookings/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await rateLimit("booking.slots", rateLimits.search);
    const url = new URL(request.url);
    const serviceId = url.searchParams.get("serviceId");
    const date = url.searchParams.get("date");
    if (!serviceId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ApiError(422, "A service and valid date are required", "VALIDATION_ERROR");
    const slots = await getAvailableSlots(serviceId, date);
    return NextResponse.json({ slots });
  } catch (error) { return apiErrorResponse(error); }
}
