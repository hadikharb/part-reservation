import "server-only";

import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { trackEvent } from "@/modules/analytics/service";
import type { ProviderSearchInput } from "./schemas";

export async function searchProviders(input: ProviderSearchInput) {
  const conditions: Prisma.Sql[] = [Prisma.sql`p."isAvailable" = true`];
  const q = input.q.replace(/[%_\\]/g, (match) => `\\${match}`);

  if (q) {
    conditions.push(Prisma.sql`(
      p."businessName" ILIKE ${`%${q}%`} ESCAPE '\\'
      OR p."profession" ILIKE ${`%${q}%`} ESCAPE '\\'
      OR p."description" ILIKE ${`%${q}%`} ESCAPE '\\'
      OR EXISTS (
        SELECT 1 FROM "Service" search_s
        JOIN "Category" search_c ON search_c."id" = search_s."categoryId"
        WHERE search_s."providerId" = p."id" AND search_s."active" = true
          AND (search_s."name" ILIKE ${`%${q}%`} ESCAPE '\\' OR search_c."name" ILIKE ${`%${q}%`} ESCAPE '\\')
      )
    )`);
  }
  if (input.category) {
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM "Service" cs
      JOIN "Category" cc ON cc."id" = cs."categoryId"
      WHERE cs."providerId" = p."id" AND cs."active" = true AND cc."slug" = ${input.category}
    )`);
  }
  if (input.city) {
    conditions.push(Prisma.sql`u."city" ILIKE ${`%${input.city.replace(/[%_\\]/g, "")}%`}`);
  }
  if (input.minRating !== undefined) {
    conditions.push(Prisma.sql`p."rating" >= ${input.minRating}`);
  }
  if (input.verified) conditions.push(Prisma.sql`p."verified" = true`);
  if (input.available === "true") {
    conditions.push(Prisma.sql`p."isAvailable" = true`);
  } else if (input.available === "false") {
    conditions.push(Prisma.sql`p."isAvailable" = false`);
  }
  if (input.minPrice !== undefined || input.maxPrice !== undefined) {
    const priceConditions: Prisma.Sql[] = [];
    if (input.minPrice !== undefined) priceConditions.push(Prisma.sql`s."priceFrom" >= ${input.minPrice}`);
    if (input.maxPrice !== undefined) priceConditions.push(Prisma.sql`s."priceFrom" <= ${input.maxPrice}`);
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM "Service" s
      WHERE s."providerId" = p."id" AND s."active" = true AND ${Prisma.join(priceConditions, " AND ")}
    )`);
  }
  if (input.available === "true" || (!input.available && input.sort !== "price")) {
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM "Availability" a
      WHERE a."providerId" = p."id" AND a."isActive" = true
    )`);
  }

  const hasCoordinates = input.latitude !== undefined && input.longitude !== undefined;
  const distanceExpression = Prisma.sql`CASE
    WHEN p."latitude" IS NULL OR p."longitude" IS NULL THEN NULL
    ELSE 6371 * acos(LEAST(1, GREATEST(-1,
      cos(radians(${input.latitude ?? 0})) * cos(radians(p."latitude")) *
      cos(radians(p."longitude") - radians(${input.longitude ?? 0})) +
      sin(radians(${input.latitude ?? 0})) * sin(radians(p."latitude"))
    )))
  END`;
  if (hasCoordinates && input.distance) {
    const delta = input.distance / 111;
    conditions.push(Prisma.sql`p."latitude" BETWEEN ${input.latitude! - delta} AND ${input.latitude! + delta}`);
    conditions.push(Prisma.sql`p."longitude" BETWEEN ${input.longitude! - delta} AND ${input.longitude! + delta}`);
    conditions.push(Prisma.sql`${distanceExpression} <= ${input.distance}`);
  }

  const order = {
    recommended: Prisma.sql`p."searchPriority" DESC, p."rating" DESC, p."reviewCount" DESC, p."id" ASC`,
    rating: Prisma.sql`p."rating" DESC, p."reviewCount" DESC, p."id" ASC`,
    price: Prisma.sql`starting_price ASC NULLS LAST, p."rating" DESC, p."id" ASC`,
    distance: Prisma.sql`distance_km ASC NULLS LAST, p."rating" DESC, p."id" ASC`,
  }[input.sort];
  const startingPrice = Prisma.sql`(
    SELECT MIN(s."priceFrom") FROM "Service" s
    WHERE s."providerId" = p."id" AND s."active" = true
  )`;
  const skip = (input.page - 1) * input.limit;

  const rows = await db.$queryRaw<
    Array<{ id: string; total: bigint; distanceKm: number | null; startingPrice: Prisma.Decimal | null }>
  >(Prisma.sql`
    SELECT p."id", COUNT(*) OVER() AS total, ${distanceExpression} AS distance_km, ${startingPrice} AS starting_price
    FROM "ProviderProfile" p
    JOIN "User" u ON u."id" = p."userId"
    WHERE ${Prisma.join(conditions, " AND ")}
    ORDER BY ${order}
    LIMIT ${input.limit} OFFSET ${skip}
  `);

  const providers = rows.length
    ? await db.providerProfile.findMany({
        where: { id: { in: rows.map((row) => row.id) } },
        include: {
          user: { select: { name: true, avatar: true, city: true } },
          services: {
            where: { active: true },
            orderBy: { priceFrom: "asc" },
            take: 1,
            select: { name: true, priceFrom: true, durationMinutes: true },
          },
        },
      })
    : [];
  const byId = new Map(providers.map((provider) => [provider.id, provider]));
  const results = rows.flatMap((row) => {
    const provider = byId.get(row.id);
    return provider
      ? [{ ...provider, distanceKm: row.distanceKm, startingPrice: row.startingPrice }]
      : [];
  });

  trackEvent("search_performed", {
    queryLength: input.q.length,
    category: input.category ?? null,
    city: input.city ?? null,
    filtersUsed: Object.keys(input).filter((key) => !["page", "limit", "sort"].includes(key)).length,
  });
  return {
    results,
    total: rows.length ? Number(rows[0].total) : 0,
    page: input.page,
    pageCount: rows.length ? Math.ceil(Number(rows[0].total) / input.limit) : 0,
  };
}

export async function searchSuggestions(query: string) {
  const normalized = query.replace(/[%_\\]/g, (match) => `\\${match}`);
  if (normalized.length < 2) return [];
  return db.$queryRaw<Array<{ name: string; slug: string; type: string }>>(Prisma.sql`
    SELECT DISTINCT s."name", c."slug", 'service' AS type
    FROM "Service" s JOIN "Category" c ON c."id" = s."categoryId"
    WHERE s."active" = true AND s."name" ILIKE ${`%${normalized}%`} ESCAPE '\\'
    LIMIT 8
  `);
}
