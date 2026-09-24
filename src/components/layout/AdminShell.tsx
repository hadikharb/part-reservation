import Link from "next/link";
import { BarChart3, CalendarDays, CheckSquare, Flag, FolderKanban, LayoutDashboard, ShieldCheck, Star, Users, WalletCards } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { localePath } from "./path";

export async function AdminShell({ locale, children, active }: { locale: Locale; children: React.ReactNode; active?: string }) {
  const t = await getDictionary(locale);
  const links = [
    { key: "", href: "/admin", label: t["admin.overview"], icon: LayoutDashboard },
    { key: "users", href: "/admin/users", label: t["admin.users"], icon: Users },
    { key: "providers", href: "/admin/providers", label: t["admin.providers"], icon: ShieldCheck },
    { key: "bookings", href: "/admin/bookings", label: t["admin.bookings"], icon: CalendarDays },
    { key: "categories", href: "/admin/categories", label: t["admin.categories"], icon: FolderKanban },
    { key: "reviews", href: "/admin/reviews", label: t["admin.reviews"], icon: Star },
    { key: "verifications", href: "/admin/verifications", label: t["admin.verifications"], icon: CheckSquare },
    { key: "reports", href: "/admin/reports", label: t["admin.reports"], icon: Flag },
    { key: "subscriptions", href: "/admin/subscriptions", label: t["admin.subscriptions"], icon: WalletCards },
    { key: "analytics", href: "/admin/analytics", label: t["admin.analytics"], icon: BarChart3 },
  ];
  return <div className="container-shell py-7 sm:py-10"><div className="mb-7 flex gap-2 overflow-x-auto pb-1">{links.map(({ key, href, label, icon: Icon }) => <Link key={href} href={localePath(locale, href)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition ${active === key ? "bg-[var(--brand)] text-white" : "bg-white text-muted hover:bg-[var(--brand-soft)] hover:text-[var(--brand-dark)]"}`}><Icon size={15} />{label}</Link>)}</div>{children}</div>;
}
