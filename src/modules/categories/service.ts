import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";
import type { Locale } from "@/config/i18n";

export function localizedCategoryName(
  category: { name: string; nameFr: string; nameAr: string },
  locale: Locale,
) {
  if (locale === "fr") return category.nameFr;
  if (locale === "ar") return category.nameAr;
  return category.name;
}

export const getCategories = cache(async (locale: Locale = "en") => {
  const categories = await db.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { services: { where: { active: true } } } },
    },
  });
  return categories.map((category) => ({
    ...category,
    localizedName: localizedCategoryName(category, locale),
  }));
});

export const getCategoryBySlug = cache(async (slug: string, locale: Locale = "en") => {
  const category = await db.category.findUnique({
    where: { slug },
    include: {
      services: {
        where: { active: true },
        include: {
          provider: {
            include: { user: { select: { name: true, avatar: true, city: true } } },
          },
        },
        take: 24,
        orderBy: { provider: { rating: "desc" } },
      },
    },
  });
  return category
    ? { ...category, localizedName: localizedCategoryName(category, locale) }
    : null;
});
