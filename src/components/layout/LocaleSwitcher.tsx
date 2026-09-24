"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { localePath } from "./path";

export function LocaleSwitcher({ locale, labels }: { locale: Locale; labels: Record<Locale, string> }) {
  const pathname = usePathname();
  const currentPath = pathname?.replace(/^\/(en|fr|ar)/, "") || "/";
  return <details className="relative"><summary className="btn btn-ghost h-10 gap-1 px-2 text-xs" aria-label="Language">{locale.toUpperCase()}<ChevronDown size={13} /></summary><div className="absolute end-0 top-11 z-50 w-32 rounded-xl border border-[var(--line)] bg-white p-1 shadow-lg">{(Object.keys(labels) as Locale[]).map((value) => <Link key={value} href={localePath(value, currentPath)} className="block rounded-lg px-3 py-2 text-xs font-bold hover:bg-[var(--brand-soft)]">{labels[value]}</Link>)}</div></details>;
}
