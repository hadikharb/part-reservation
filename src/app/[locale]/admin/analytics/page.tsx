import { Activity, BarChart3, Search, TrendingUp } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { requireRole } from "@/modules/auth/session";
import { getAdminOverview } from "@/modules/admin/service";
import { AdminShell } from "@/components/layout/AdminShell";
import { Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params; const t = await getDictionary(locale); await requireRole(["ADMIN"], "/admin/analytics"); const overview = await getAdminOverview();
  const max = Math.max(overview.searches, overview.bookings, overview.users, 1);
  return <AdminShell locale={locale} active="analytics"><div><p className="eyebrow">{t["admin.analytics"]}</p><h1 className="mt-2 text-3xl font-black">Platform analytics</h1><p className="mt-2 text-sm text-muted">Privacy-conscious operational metrics for the Taski team.</p></div><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Metric icon={<Search size={18} />} label="Searches" value={overview.searches} /><Metric icon={<Activity size={18} />} label="Bookings" value={overview.bookings} /><Metric icon={<TrendingUp size={18} />} label="Conversion" value={`${overview.conversionRate}%`} /><Metric icon={<BarChart3 size={18} />} label="New users" value={overview.newUsers} /></div><Card className="mt-6 p-5 sm:p-7"><h2 className="font-extrabold">Marketplace activity</h2><div className="mt-8 space-y-6"><Bar label="Searches" value={overview.searches} max={max} /><Bar label="Bookings" value={overview.bookings} max={max} /><Bar label="Users" value={overview.users} max={max} /></div></Card></AdminShell>;
}
function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) { return <Card className="p-5"><div className="flex items-center gap-2 text-muted">{icon}<span className="text-xs font-bold">{label}</span></div><p className="mt-4 text-3xl font-black">{value}</p></Card>; }
function Bar({ label, value, max }: { label: string; value: number; max: number }) { return <div><div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{label}</span><span className="font-black">{value}</span></div><div className="h-3 rounded-full bg-[#edf1ef]"><div className="h-full rounded-full bg-[var(--brand)]" style={{ width: `${Math.max(value ? 4 : 0, (value / max) * 100)}%` }} /></div></div>; }
