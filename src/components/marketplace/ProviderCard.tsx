import Link from "next/link";
import { CheckCircle2, MapPin, Star } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { formatMoney } from "@/lib/utils";
import { Avatar, Rating } from "@/components/ui/primitives";
import { Card } from "@/components/ui/primitives";
import { localePath } from "@/components/layout/path";

type DecimalLike = { toString(): string };

export type ProviderCardData = {
  id: string;
  slug: string;
  businessName: string;
  profession: string;
  verified: boolean;
  rating: DecimalLike | number;
  reviewCount: number;
  completedJobs: number;
  isAvailable: boolean;
  user: { name: string; avatar: string | null; city: string | null };
  services: Array<{ name: string; priceFrom: DecimalLike | number; durationMinutes: number }>;
  distanceKm?: number | null;
};

export async function ProviderCard({ provider, locale, featured = false }: { provider: ProviderCardData; locale: Locale; featured?: boolean }) {
  const t = await getDictionary(locale);
  const price = Number(provider.services[0]?.priceFrom ?? 0);
  return (
    <Card className="card-hover overflow-hidden">
      <div className="flex gap-4 p-4 sm:p-5">
        <Avatar name={provider.businessName} src={provider.user.avatar} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link href={localePath(locale, `/providers/${provider.slug}`)} className="block truncate text-base font-extrabold hover:text-[var(--brand)]">{provider.businessName}</Link>
              <p className="mt-0.5 truncate text-sm text-muted">{provider.profession}</p>
            </div>
            {provider.verified && <CheckCircle2 size={19} className="shrink-0 text-[var(--brand)]" aria-label={t["common.verified"]} />}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <Rating value={Number(provider.rating)} count={provider.reviewCount} label={t["common.rating"]} />
            {provider.user.city && <span className="inline-flex items-center gap-1"><MapPin size={13} />{provider.user.city}</span>}
            {provider.distanceKm != null && <span>{provider.distanceKm.toFixed(1)} km</span>}
          </div>
          <div className="mt-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] text-muted">{t["common.from"]}</p>
              <p className="font-extrabold text-[var(--brand-dark)]">{price ? formatMoney(price, locale) : "—"}</p>
            </div>
            <Link href={localePath(locale, `/providers/${provider.slug}`)} className="btn btn-secondary h-9 min-h-9 px-3 text-xs">{t["common.seeMore"]}</Link>
          </div>
        </div>
      </div>
      {featured && <div className="flex items-center gap-2 border-t border-[var(--line)] bg-[#fbfcfb] px-4 py-2.5 text-xs text-muted sm:px-5"><Star size={13} className="text-[var(--accent)]" />{provider.completedJobs} {t["common.completedJobs"].toLowerCase()}</div>}
    </Card>
  );
}
