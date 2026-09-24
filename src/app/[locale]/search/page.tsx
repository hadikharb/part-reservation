import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { getCategories } from "@/modules/categories/service";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { providerSearchSchema } from "@/modules/search/schemas";
import { searchProviders } from "@/modules/search/service";
import { GeoFilter } from "@/components/search/GeoFilter";
import { SearchBar } from "@/components/search/SearchBar";
import { FilterBar } from "@/components/search/FilterBar";
import { ProviderCard } from "@/components/marketplace/ProviderCard";
import { Button, LinkButton } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Card } from "@/components/ui/primitives";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { localePath } from "@/components/layout/path";

export const dynamic = "force-dynamic";

export default async function SearchPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  const raw = await searchParams;
  const t = await getDictionary(locale);
  const parsed = providerSearchSchema.safeParse(Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]).filter(([, value]) => value !== undefined)));
  const query = parsed.success ? parsed.data : providerSearchSchema.parse({});
  let categories: Awaited<ReturnType<typeof getCategories>> = [];
  let result: Awaited<ReturnType<typeof searchProviders>> | null = null;
  let failed = false;
  try { await rateLimit("search.page", rateLimits.search); [categories, result] = await Promise.all([getCategories(locale), searchProviders(query)]); } catch (error) { console.error("search.data", error); failed = true; }
  if (failed || !result) return <div className="container-shell py-16"><ErrorState title={t["error.genericTitle"]} body={t["error.genericBody"]} /></div>;
  const makeUrl = (page: number) => { const params = new URLSearchParams(); for (const [key, value] of Object.entries(raw)) { if (Array.isArray(value)) { if (value[0]) params.set(key, value[0]); } else if (value) params.set(key, value); } params.set("page", String(page)); return localePath(locale, `/search?${params.toString()}`); };
  return <div className="container-shell py-8 sm:py-12"><div className="max-w-3xl"><p className="eyebrow">{t["common.search"]}</p><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{t["search.title"]}</h1><p className="mt-3 text-muted">{t["search.body"]}</p></div><div className="mt-8 max-w-4xl"><SearchBar locale={locale} initialQuery={query.q} /></div><Card className="mt-6 p-4 sm:p-5"><div className="flex items-center gap-2 text-sm font-extrabold"><SlidersHorizontal size={17} className="text-[var(--brand)]" />{t["common.search"]}</div><form method="get" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><GeoFilter /><div><label className="label" htmlFor="category">{t["nav.search"]}</label><Select id="category" name="category" defaultValue={query.category ?? ""}><option value="">{t["common.all"]}</option>{categories.map((category) => <option key={category.id} value={category.slug}>{category.localizedName}</option>)}</Select></div><div><label className="label" htmlFor="city">{t["common.city"]}</label><Input id="city" name="city" defaultValue={query.city ?? ""} placeholder="Tunis" /></div><div><label className="label" htmlFor="minRating">{t["common.rating"]}</label><Select id="minRating" name="minRating" defaultValue={query.minRating?.toString() ?? ""}><option value="">{t["common.all"]}</option><option value="4">4+ ★</option><option value="3">3+ ★</option></Select></div><div><label className="label" htmlFor="maxPrice">{t["common.price"]}</label><Input id="maxPrice" name="maxPrice" type="number" min="0" step="1" defaultValue={query.maxPrice ?? ""} placeholder="TND" /></div><div className="flex items-center gap-4 sm:col-span-2 lg:col-span-4"><label className="inline-flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="verified" value="true" defaultChecked={query.verified === "true"} className="h-4 w-4 accent-[var(--brand)]" />{t["common.verified"]}</label><label className="inline-flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="available" value="true" defaultChecked={query.available === "true"} className="h-4 w-4 accent-[var(--brand)]" />{t["common.available"]}</label><Button type="submit" size="sm" className="ms-auto">{t["common.search"]}</Button></div></form></Card><div className="mt-6 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted"><strong className="text-[var(--foreground)]">{result.total}</strong> {t["common.providersFound"]}</p><FilterBar locale={locale} activeCategory={query.category} activeCity={query.city} activeVerified={query.verified} /></div>{result.results.length ? <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{result.results.map((provider) => <ProviderCard key={provider.id} provider={provider} locale={locale} />)}</div> : <div className="mt-8"><EmptyState title={t["common.noResults"]} body="Try a different service, city, or filter." action={<LinkButton href={localePath(locale, "/search")} variant="secondary">{t["common.all"]}</LinkButton>} /></div>}{result.pageCount > 1 && <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">{result.page > 1 && <LinkButton href={makeUrl(result.page - 1)} variant="secondary" size="sm"><ChevronLeft size={15} />{t["common.back"]}</LinkButton>}<span className="px-3 text-sm font-bold">{result.page} / {result.pageCount}</span>{result.page < result.pageCount && <LinkButton href={makeUrl(result.page + 1)} variant="secondary" size="sm">{t["common.next"]}<ChevronRight size={15} /></LinkButton>}</nav>}</div>;
}
