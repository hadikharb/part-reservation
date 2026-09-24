import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/lib/api";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { providerSearchSchema } from "@/modules/search/schemas";
import { searchProviders } from "@/modules/search/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await rateLimit("search.api", rateLimits.search);
    const url = new URL(request.url);
    const query = providerSearchSchema.parse(Object.fromEntries(url.searchParams));
    const result = await searchProviders(query);
    return NextResponse.json(result);
  } catch (error) { return apiErrorResponse(error); }
}
