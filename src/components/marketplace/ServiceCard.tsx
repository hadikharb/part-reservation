import Link from "next/link";
import { Clock3 } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { formatMoney } from "@/lib/utils";
import { Card, Badge } from "@/components/ui/primitives";
import { localePath } from "@/components/layout/path";

export async function ServiceCard({ service, providerSlug, locale }: { service: { id: string; name: string; description: string; priceFrom: number | { toString(): string }; durationMinutes: number; category?: { name: string; nameFr: string; nameAr: string } }; providerSlug: string; locale: Locale }) {
  const t = await getDictionary(locale);
  const categoryName = service.category ? locale === "fr" ? service.category.nameFr : locale === "ar" ? service.category.nameAr : service.category.name : "";
  return (
    <Card className="card-hover p-5">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="eyebrow mb-2">{categoryName}</p><Link href={localePath(locale, `/providers/${providerSlug}`)}><h3 className="font-extrabold leading-6 hover:text-[var(--brand)]">{service.name}</h3></Link></div><Badge tone="green">{formatMoney(Number(service.priceFrom), locale)}</Badge></div>
      <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">{service.description}</p>
      <div className="mt-5 flex items-center justify-between"><span className="inline-flex items-center gap-1.5 text-xs text-muted"><Clock3 size={14} />{service.durationMinutes} {t["common.min"]}</span><Link href={localePath(locale, `/book/${service.id}`)} className="btn btn-primary h-9 min-h-9 px-3 text-xs">{t["common.bookNow"]}</Link></div>
    </Card>
  );
}
