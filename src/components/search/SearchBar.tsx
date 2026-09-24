"use client";

import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getClientDictionary } from "@/i18n/client";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { localePath } from "@/components/layout/path";

export function SearchBar({ locale, initialQuery = "", compact = false }: { locale: Locale; initialQuery?: string; compact?: boolean }) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const t = getClientDictionary(locale);
  return (
    <form action={localePath(locale, "/search")} method="get" className={compact ? "flex gap-2" : "rounded-2xl border border-[var(--line)] bg-white p-2 shadow-[0_10px_30px_rgb(20_33_27_/_5%)]"}>
      <div className={compact ? "flex flex-1 gap-2" : "flex flex-col gap-2 sm:flex-row"}>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted" size={19} />
          <Input name="q" defaultValue={initialQuery} placeholder={t["home.searchPlaceholder"]} className={compact ? "ps-11" : "h-13 ps-11"} aria-label={t["common.search"]} />
        </div>
        {!compact && <Input name="city" placeholder={t["common.city"]} className="sm:max-w-44" aria-label={t["common.city"]} />}
        {filtersOpen && !compact && <div className="grid gap-2 sm:grid-cols-3">
          <Select name="minRating" defaultValue=""><option value="">{t["common.rating"]}: {t["common.all"]}</option><option value="4">4+ ★</option><option value="3">3+ ★</option></Select>
          <Select name="verified" defaultValue=""><option value="">{t["common.verified"]}: {t["common.all"]}</option><option value="true">{t["common.verified"]}</option></Select>
          <Select name="sort" defaultValue="recommended"><option value="recommended">{t["common.search"]}</option><option value="rating">{t["common.rating"]}</option><option value="price">{t["common.price"]}</option></Select>
        </div>}
      </div>
      <div className={compact ? "flex" : "mt-2 flex items-center justify-between gap-2"}>
        {!compact && <button type="button" onClick={() => setFiltersOpen((open) => !open)} className="btn btn-ghost h-9 px-2 text-xs"><SlidersHorizontal size={15} />{t["common.all"]}</button>}
        <Button type="submit" className={compact ? "px-4" : "ms-auto px-5"}>{t["common.search"]}</Button>
      </div>
    </form>
  );
}
