import Link from "next/link";
import { BarChart3, CalendarDays, CreditCard, LayoutDashboard, Settings2, UserRound } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { localePath } from "./path";

export async function ProviderShell({ locale, children, active }: { locale: Locale; children: React.ReactNode; active: string }) {
  const t = await getDictionary(locale);
  const links = [
    { key: "dashboard", href: "/provider", label: t["nav.dashboard"], icon: LayoutDashboard },
    { key: "bookings", href: "/provider/bookings", label: t["nav.bookings"], icon: CalendarDays },
    { key: "profile", href: "/provider/profile", label: t["dashboard.profile"], icon: UserRound },
    { key: "services", href: "/provider/services", label: t["dashboard.services"], icon: Settings2 },
    { key: "availability", href: "/provider/availability", label: t["dashboard.availability"], icon: CalendarDays },
    { key: "analytics", href: "/provider/analytics", label: t["dashboard.analytics"], icon: BarChart3 },
    { key: "subscription", href: "/provider/subscription", label: t["dashboard.subscription"], icon: CreditCard },
  ];
  return <div className="container-shell py-7 sm:py-10"><div className="mb-7 flex gap-2 overflow-x-auto pb-1">{links.map(({ key, href, label, icon: Icon }) => <Link key={key} href={localePath(locale, href)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition ${active === key ? "bg-[var(--brand)] text-white" : "bg-white text-muted hover:bg-[var(--brand-soft)] hover:text-[var(--brand-dark)]"}`}><Icon size={15} />{label}</Link>)}</div>{children}</div>;
}
