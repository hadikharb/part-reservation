import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { Card } from "@/components/ui/primitives";
import { localePath } from "@/components/layout/path";

export async function CategoryCard({ category, locale }: { category: { slug: string; localizedName: string; icon: string; _count?: { services: number } }; locale: Locale }) {
  const t = await getDictionary(locale);
  return (
    <Link href={localePath(locale, `/categories/${category.slug}`)} className="group">
      <Card className="card-hover flex min-h-28 flex-col justify-between p-4">
        <div className="flex items-start justify-between"><span className="text-3xl" aria-hidden="true">{category.icon}</span><ArrowUpRight size={16} className="text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--brand)]" /></div>
        <div><p className="text-sm font-extrabold leading-5">{category.localizedName}</p><p className="mt-0.5 text-xs text-muted">{category._count?.services ?? 0} {t["common.services"].toLowerCase()}</p></div>
      </Card>
    </Link>
  );
}
