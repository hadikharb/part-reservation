import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/lib/api";
import { processPaymentWebhook } from "@/modules/subscriptions/service";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ provider: string }> }) {
  try {
    const { provider } = await params;
    if (provider !== "mock" && provider !== "payments") return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
    const rawBody = await request.text();
    const signature = request.headers.get("x-payment-signature");
    const result = await processPaymentWebhook(rawBody, signature);
    return NextResponse.json(result);
  } catch (error) { return apiErrorResponse(error); }
}
