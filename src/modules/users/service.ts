import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";

export const getUserProfile = cache(async (userId: string) => {
  return db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      city: true,
      avatar: true,
      role: true,
      createdAt: true,
      favorites: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { provider: { select: { id: true, slug: true, businessName: true, profession: true, verified: true, rating: true, reviewCount: true } } },
      },
    },
  });
});
