"use server";

import { z } from "zod";

import { db } from "@/lib/db";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { requireUser } from "@/modules/auth/session";

const reportSchema = z.object({ providerId: z.string().cuid(), reason: z.enum(["FRAUD", "SPAM", "INAPPROPRIATE", "SAFETY", "OTHER"]), details: z.string().trim().min(10).max(2000) });

export async function createReportAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireUser();
  if (user.role !== "CUSTOMER") return;
  const values = reportSchema.parse(Object.fromEntries(formData));
  await rateLimit("report.create", rateLimits.mutation, user.id);
  const existing = await db.report.findFirst({ where: { reporterId: user.id, providerId: values.providerId, status: { in: ["OPEN", "REVIEWING"] } } });
  if (existing) return;
  await db.report.create({ data: { reporterId: user.id, ...values } });
}
