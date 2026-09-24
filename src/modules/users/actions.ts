"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { requireUser } from "@/modules/auth/session";
import { updateUserProfileSchema } from "./schemas";

export async function updateUserProfileAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireUser("/profile");
  await rateLimit("user.profile", rateLimits.mutation, user.id);
  const values = updateUserProfileSchema.parse(Object.fromEntries(formData));
  await db.user.update({ where: { id: user.id }, data: { name: values.name, phone: values.phone || null, city: values.city || null } });
  revalidatePath("/profile");
}
