import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";

export const getActiveService = cache(async (serviceId: string) => {
  return db.service.findUnique({
    where: { id: serviceId, active: true },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      provider: { include: { user: { select: { name: true, avatar: true, city: true } }, availability: { where: { isActive: true } } } },
    },
  });
});

export async function getProviderServices(providerId: string) {
  return db.service.findMany({
    where: { providerId },
    include: { category: true, images: { orderBy: { sortOrder: "asc" } } },
    orderBy: [{ active: "desc" }, { createdAt: "desc" }],
  });
}
