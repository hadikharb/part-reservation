import Link from "next/link";

import { defaultLocale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { localePath } from "@/components/layout/path";

export default async function NotFound() {
  const locale = defaultLocale;
  const t = await getDictionary(locale);
  return <div className="container-shell flex min-h-[65vh] flex-col items-center justify-center text-center"><div className="mb-5 text-6xl">🧭</div><h1 className="text-3xl font-black">{t["error.notFoundTitle"]}</h1><p className="mt-3 text-muted">{t["error.notFoundBody"]}</p><Link href={localePath(locale)} className="btn btn-primary mt-7">{t["nav.home"]}</Link></div>;
}
