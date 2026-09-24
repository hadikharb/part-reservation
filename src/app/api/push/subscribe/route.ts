import { NextResponse } from "next/server";
import { z } from "zod";

import { apiErrorResponse, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { requireApiUser } from "@/modules/auth/session";

const subscriptionSchema = z.object({ endpoint: z.string().url().max(2000), keys: z.object({ p256dh: z.string().min(20).max(500), auth: z.string().min(10).max(500) }) });

export async function POST(request: Request) {
  try { await assertSameOrigin(); const user = await requireApiUser(); await rateLimit("push.subscribe", rateLimits.mutation, user.id); const values = subscriptionSchema.parse(await request.json()); const subscription = await db.pushSubscription.upsert({ where: { endpoint: values.endpoint }, create: { userId: user.id, endpoint: values.endpoint, p256dh: values.keys.p256dh, auth: values.keys.auth }, update: { userId: user.id, p256dh: values.keys.p256dh, auth: values.keys.auth } }); return NextResponse.json({ id: subscription.id }, { status: 201 }); } catch (error) { return apiErrorResponse(error); }
}

export async function DELETE(request: Request) {
  try { await assertSameOrigin(); const user = await requireApiUser(); const values = z.object({ endpoint: z.string().url() }).parse(await request.json()); await db.pushSubscription.deleteMany({ where: { endpoint: values.endpoint, userId: user.id } }); return NextResponse.json({ deleted: true }); } catch (error) { return apiErrorResponse(error instanceof ApiError ? error : error); }
}
