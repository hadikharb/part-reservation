import Link from "next/link";
import { MapPin, SlidersHorizontal } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { Badge } from "@/components/ui/primitives";
import { localePath } from "@/components/layout/path";

export async function FilterBar({ locale, activeCategory, activeCity, activeVerified }: { locale: Locale; activeCategory?: string; activeCity?: string; activeVerified?: string }) {
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 text-xs font-bold text-muted"><SlidersHorizontal size={14} />{t["common.search"]}</span>
      {activeCity && <Badge tone="green"><MapPin size={12} />{activeCity}</Badge>}
      {activeCategory && <Badge tone="blue">{activeCategory}</Badge>}
      {activeVerified === "true" && <Badge tone="green">{t["common.verified"]}</Badge>}
      {(activeCity || activeCategory || activeVerified) && <Link href={localePath(locale, "/search")} className="text-xs font-bold text-[var(--brand)] hover:underline">{t["common.all"]}</Link>}
    </div>
  );
}
