import Link from "next/link";

import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/i18n";
import { localePath } from "./path";

export async function Footer({ locale }: { locale: Locale }) {
  const t = await getDictionary(locale);
  return <footer className="mt-20 border-t border-[var(--line)] bg-white"><div className="container-shell flex flex-col gap-6 py-10 sm:flex-row sm:items-end sm:justify-between"><div><Link href={localePath(locale)} className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand)] font-black text-white">T</span><span className="font-black">{t["app.name"]}</span></Link><p className="mt-3 max-w-xs text-xs leading-5 text-muted">{t["footer.rights"].replace("{year}", String(new Date().getFullYear()))}</p></div><div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-muted"><Link href={localePath(locale, "/register")} className="hover:text-[var(--brand)]">{t["footer.provider"]}</Link><Link href={localePath(locale, "/about")} className="hover:text-[var(--brand)]">{t["footer.about"]}</Link><Link href={localePath(locale, "/help")} className="hover:text-[var(--brand)]">{t["footer.help"]}</Link><Link href={localePath(locale, "/terms")} className="hover:text-[var(--brand)]">{t["footer.terms"]}</Link><Link href={localePath(locale, "/privacy")} className="hover:text-[var(--brand)]">{t["footer.privacy"]}</Link></div></div></footer>;
}
