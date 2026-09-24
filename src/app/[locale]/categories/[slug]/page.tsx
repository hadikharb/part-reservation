import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Grid2X2 } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { getCategoryBySlug } from "@/modules/categories/service";
import { ServiceCard } from "@/components/marketplace/ServiceCard";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/states";
import { localePath } from "@/components/layout/path";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const category = await getCategoryBySlug(slug, locale);
  return { title: category?.localizedName ?? "Category", description: category?.description ?? "Explore local services on Taski.", alternates: { languages: { en: `/en/categories/${slug}`, fr: `/fr/categories/${slug}`, ar: `/ar/categories/${slug}` } } };
}

export default async function CategoryPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const t = await getDictionary(locale);
  const category = await getCategoryBySlug(slug, locale);
  if (!category) notFound();
  return <div className="container-shell py-8 sm:py-12"><LinkButton href={localePath(locale, "/search")} variant="ghost" size="sm" className="mb-7"><ArrowLeft size={16} />{t["common.back"]}</LinkButton><div className="flex items-start gap-4"><span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-3xl">{category.icon}</span><div><p className="eyebrow">{t["nav.search"]}</p><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{category.localizedName}</h1>{category.description && <p className="mt-3 max-w-2xl text-muted">{category.description}</p>}</div></div><div className="mt-10 flex items-center justify-between"><h2 className="section-title">{category.localizedName}</h2><span className="inline-flex items-center gap-1 text-sm text-muted"><Grid2X2 size={16} />{category.services.length} {t["common.services"].toLowerCase()}</span></div>{category.services.length ? <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{category.services.map((service) => <ServiceCard key={service.id} service={service} providerSlug={service.provider.slug} locale={locale} />)}</div> : <div className="mt-6"><EmptyState title={t["common.empty"]} body={t["common.noResults"]} action={<LinkButton href={localePath(locale, "/search")} variant="secondary">{t["common.viewAll"]}</LinkButton>} /></div>}<Card className="mt-12 bg-[#eaf5ee] p-6 text-center sm:p-10"><h2 className="text-2xl font-black">{t["category.needTitle"]}</h2><p className="mx-auto mt-2 max-w-lg text-sm text-muted">{t["category.needBody"]}</p><LinkButton href={localePath(locale, "/search")} className="mt-5">{t["common.search"]}</LinkButton></Card></div>;
}
