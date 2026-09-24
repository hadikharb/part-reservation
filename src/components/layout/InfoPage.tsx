import { ArrowLeft } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { Card } from "@/components/ui/primitives";
import { LinkButton } from "@/components/ui/button";
import { localePath } from "./path";

export async function InfoPage({ locale, title, children }: { locale: Locale; title: string; children: React.ReactNode }) {
  const t = await getDictionary(locale);
  return <div className="container-shell max-w-3xl py-10 sm:py-16"><LinkButton href={localePath(locale)} variant="ghost" size="sm" className="mb-7"><ArrowLeft size={16} />{t["nav.home"]}</LinkButton><Card className="p-6 sm:p-10"><h1 className="text-3xl font-black tracking-tight">{title}</h1><div className="mt-7 space-y-5 text-sm leading-7 text-[#4f5e56]">{children}</div></Card></div>;
}
