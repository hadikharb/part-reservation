"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { isLocale, type Locale } from "@/config/i18n";
import { getClientDictionary } from "@/i18n/client";

export default function LocaleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const pathname = usePathname();
  const segment = pathname?.split("/")[1] ?? "en";
  const locale: Locale = isLocale(segment) ? segment : "en";
  const t = getClientDictionary(locale);
  useEffect(() => { console.error(error); }, [error]);
  return <div className="container-shell flex min-h-[60vh] flex-col items-center justify-center text-center"><div className="mb-4 text-4xl">🛠️</div><h1 className="text-2xl font-black">{t["error.genericTitle"]}</h1><p className="mt-2 max-w-md text-sm text-muted">{t["error.genericBody"]}</p><button onClick={reset} className="btn btn-primary mt-6">{t["common.tryAgain"]}</button></div>;
}
