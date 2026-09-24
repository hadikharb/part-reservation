"use server";

import { assertSameOrigin } from "@/lib/security";
import { requireUser } from "@/modules/auth/session";
import { markNotificationsRead } from "./service";

export async function markNotificationsReadAction() {
  await assertSameOrigin();
  const user = await requireUser("/notifications");
  await markNotificationsRead(user.id);
}
