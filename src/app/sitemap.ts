import type { MetadataRoute } from "next";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { locales } from "@/config/i18n";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.APP_URL.replace(/\/$/, "");
  const staticUrls = ["", "/search"].flatMap((path) => locales.map((locale) => ({ url: `${base}/${locale}${path}`, changeFrequency: "daily" as const, priority: path ? 0.8 : 1 })));
  let providerUrls: MetadataRoute.Sitemap = [];
  let categoryUrls: MetadataRoute.Sitemap = [];
  try {
    const [providers, categories] = await Promise.all([db.providerProfile.findMany({ where: { isAvailable: true }, select: { slug: true, updatedAt: true } }), db.category.findMany({ where: { isActive: true }, select: { slug: true } })]);
    providerUrls = providers.flatMap((provider) => locales.map((locale) => ({ url: `${base}/${locale}/providers/${provider.slug}`, lastModified: provider.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })));
    categoryUrls = categories.flatMap((category) => locales.map((locale) => ({ url: `${base}/${locale}/categories/${category.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })));
  } catch { /* public sitemap remains available during database provisioning */ }
  return [...staticUrls, ...categoryUrls, ...providerUrls];
}
