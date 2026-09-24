import Link from "next/link";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { localePath } from "@/components/layout/path";

export default async function ForbiddenPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params; const t = await getDictionary(locale);
  return <div className="container-shell flex min-h-[65vh] flex-col items-center justify-center text-center"><div className="mb-5 text-5xl">🔒</div><h1 className="text-3xl font-black">Access restricted</h1><p className="mt-3 max-w-md text-sm text-muted">Your account does not have permission to view this page.</p><Link href={localePath(locale)} className="btn btn-primary mt-7">{t["nav.home"]}</Link></div>;
}
