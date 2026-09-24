import { ArrowRight, MapPin, ShieldCheck, Sparkles, Zap } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { getCurrentUser } from "@/modules/auth/session";
import { getCategories } from "@/modules/categories/service";
import { getEmergencyProviders, getPopularProviders, getRecommendedProviders } from "@/modules/providers/service";
import { firstName } from "@/lib/utils";
import { SearchBar } from "@/components/search/SearchBar";
import { CategoryCard } from "@/components/marketplace/CategoryCard";
import { ProviderCard } from "@/components/marketplace/ProviderCard";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { localePath } from "@/components/layout/path";

export const dynamic = "force-dynamic";

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getDictionary(locale);
  let data: { categories: Awaited<ReturnType<typeof getCategories>>; popular: Awaited<ReturnType<typeof getPopularProviders>>; recommended: Awaited<ReturnType<typeof getRecommendedProviders>>; emergency: Awaited<ReturnType<typeof getEmergencyProviders>>; userName: string | null; city: string } | null = null;
  let failed = false;
  try {
    const [categories, popular, recommended, emergency, user] = await Promise.all([
      getCategories(locale),
      getPopularProviders(6),
      getRecommendedProviders(6),
      getEmergencyProviders(3),
      getCurrentUser(),
    ]);
    data = { categories, popular, recommended, emergency, userName: user?.name ?? null, city: user?.city ?? "Tunis" };
  } catch (error) {
    console.error("home.data", error);
    failed = true;
  }

  if (failed || !data) return <div className="container-shell py-16"><ErrorState title={t["error.genericTitle"]} body={t["error.genericBody"]} /></div>;
  return <div>
    <section className="relative overflow-hidden bg-[#eaf5ee]"><div className="absolute -end-24 -top-28 h-80 w-80 rounded-full bg-[#cfe8d8] blur-3xl" /><div className="absolute -bottom-32 start-1/3 h-72 w-72 rounded-full bg-[#f9e7c9] blur-3xl" /><div className="container-shell relative grid gap-10 py-14 sm:py-20 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:py-24"><div><p className="eyebrow">{t["home.introEyebrow"]}</p><h1 className="mt-4 max-w-2xl text-4xl font-black leading-[1.08] tracking-[-0.045em] sm:text-6xl">{t["home.introTitle"]}</h1><p className="mt-5 max-w-xl text-base leading-7 text-[#52645a] sm:text-lg">{data.userName ? `${t["home.greeting"]}, ${firstName(data.userName)}.` : t["home.introBody"]}</p><div className="mt-8 max-w-2xl"><SearchBar locale={locale} /></div><div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#617269]"><span className="inline-flex items-center gap-1.5"><ShieldCheck size={15} className="text-[var(--brand)]" />{t["home.verifiedProfessionals"]}</span><span className="inline-flex items-center gap-1.5"><Zap size={15} className="text-[var(--accent)]" />{t["home.fastBooking"]}</span><span className="inline-flex items-center gap-1.5"><MapPin size={15} className="text-[var(--brand)]" />{data.city}</span></div></div><Card className="relative overflow-hidden border-white/70 bg-white/80 p-5 shadow-2xl shadow-[#397b5420] sm:p-7"><div className="absolute end-5 top-5 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[10px] font-black text-[var(--brand-dark)]">TUNISIA</div><div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand)] text-2xl text-white">✦</div><p className="max-w-xs text-2xl font-black leading-tight tracking-tight">{t["home.trustedWay"]}</p><div className="mt-7 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-[#f7f9f8] p-3"><p className="text-2xl font-black text-[var(--brand-dark)]">4.8</p><p className="mt-1 text-[11px] text-muted">{t["home.averageRating"]}</p></div><div className="rounded-2xl bg-[#f7f9f8] p-3"><p className="text-2xl font-black text-[var(--brand-dark)]">24/7</p><p className="mt-1 text-[11px] text-muted">{t["home.support"]}</p></div></div><div className="mt-7 flex items-center gap-2 text-xs font-bold text-[var(--brand-dark)]"><Sparkles size={15} />{t["home.trustedBy"]}<ArrowRight size={14} /></div></Card></div></section>

    <section className="container-shell py-12 sm:py-16"><div className="flex items-end justify-between gap-3"><div><p className="eyebrow">{t["home.greeting"]}</p><h2 className="section-title mt-1">{t["home.categories"]}</h2></div><LinkButton href={localePath(locale, "/search")} variant="ghost" size="sm">{t["common.viewAll"]}<ArrowRight size={15} /></LinkButton></div>{data.categories.length ? <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{data.categories.map((category) => <CategoryCard key={category.id} category={category} locale={locale} />)}</div> : <div className="mt-5"><EmptyState title={t["common.empty"]} body={t["common.noResults"]} /></div>}</section>

    <section className="bg-white py-12 sm:py-16"><div className="container-shell"><div className="flex items-end justify-between gap-3"><div><p className="eyebrow">{t["home.popular"]}</p><h2 className="section-title mt-1">{t["home.popular"]}</h2></div><LinkButton href={localePath(locale, "/search?sort=rating")} variant="ghost" size="sm">{t["common.viewAll"]}<ArrowRight size={15} /></LinkButton></div>{data.popular.length ? <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{data.popular.map((provider) => <ProviderCard key={provider.id} provider={provider} locale={locale} />)}</div> : <div className="mt-5"><EmptyState title={t["common.empty"]} body={t["common.noResults"]} /></div>}</div></section>

    <section className="container-shell py-12 sm:py-16"><Card className="overflow-hidden bg-[#173d2b] p-6 text-white sm:p-8"><div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-center"><div><p className="eyebrow text-[#9dd3b1]">{t["home.emergency"]}</p><h2 className="mt-2 text-3xl font-black tracking-tight">{t["home.emergencyBody"]}</h2><p className="mt-3 max-w-md text-sm leading-6 text-[#c6dfce]">{t["home.introBody"]}</p><LinkButton href={localePath(locale, "/search?category=emergency-services&available=true")} variant="secondary" className="mt-6 border-white/20 bg-white/10 text-white hover:bg-white/20">{t["home.exploreEmergency"]}<ArrowRight size={16} /></LinkButton></div><div className="grid gap-3 sm:grid-cols-3">{data.emergency.map((provider) => <ProviderCard key={provider.id} provider={provider} locale={locale} />)}</div></div></Card></section>

    <section className="container-shell py-12 pb-20 sm:py-16"><div className="flex items-end justify-between gap-3"><div><p className="eyebrow">{t["home.forYou"]}</p><h2 className="section-title mt-1">{t["home.recommended"]}</h2></div><LinkButton href={localePath(locale, "/search?sort=recommended")} variant="ghost" size="sm">{t["common.viewAll"]}<ArrowRight size={15} /></LinkButton></div>{data.recommended.length ? <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{data.recommended.map((provider) => <ProviderCard key={provider.id} provider={provider} locale={locale} featured />)}</div> : <div className="mt-5"><EmptyState title={t["common.empty"]} body={t["common.noResults"]} /></div>}</section>

    <section className="border-y border-[var(--line)] bg-white py-10"><div className="container-shell flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center"><div><p className="eyebrow">{t["home.becomeProvider"]}</p><h2 className="mt-2 text-2xl font-black">{t["home.turnTitle"]}</h2><p className="mt-2 text-sm text-muted">{t["home.turnBody"]}</p></div><LinkButton href={localePath(locale, "/register")} variant="primary">{t["home.becomeProvider"]}<ArrowRight size={16} /></LinkButton></div></section>
  </div>;
}
