import { BarChart3, Eye, FileCheck2, TrendingUp } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { requireProvider } from "@/modules/auth/session";
import { getProviderDashboard } from "@/modules/providers/service";
import { ProviderShell } from "@/components/layout/ProviderShell";
import { Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function ProviderAnalyticsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params; const t = await getDictionary(locale); const user = await requireProvider("/provider/analytics"); const data = await getProviderDashboard(user.provider.id);
  const counts = Object.fromEntries(data.eventCounts.map((event) => [event.name, event._count]));
  const views = counts.provider_profile_viewed ?? 0; const requests = counts.booking_requested ?? 0; const completed = counts.booking_completed ?? 0;
  const max = Math.max(views, requests, completed, 1);
  return <ProviderShell locale={locale} active="analytics"><div><p className="eyebrow">{t["dashboard.analytics"]}</p><h1 className="mt-2 text-3xl font-black">Performance</h1><p className="mt-2 text-sm text-muted">A privacy-conscious view of your last 30 days.</p></div><div className="mt-8 grid gap-4 sm:grid-cols-3"><Metric icon={<Eye size={18} />} label="Profile views" value={views} /><Metric icon={<FileCheck2 size={18} />} label="Booking requests" value={requests} /><Metric icon={<TrendingUp size={18} />} label="Completed bookings" value={completed} /></div><div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_.8fr]"><Card className="p-5 sm:p-7"><div className="flex items-center gap-2"><BarChart3 className="text-[var(--brand)]" size={20} /><h2 className="font-extrabold">Activity</h2></div><div className="mt-8 space-y-6"><Bar label="Profile views" value={views} max={max} color="bg-[var(--brand)]" /><Bar label="Booking requests" value={requests} max={max} color="bg-[var(--accent)]" /><Bar label="Completed bookings" value={completed} max={max} color="bg-[#5a8bd4]" /></div></Card><Card className="bg-[#eaf5ee] p-5 sm:p-7"><h2 className="font-extrabold">Improve your conversion</h2><ul className="mt-5 space-y-4 text-sm leading-6 text-[#4f6d59]"><li className="flex gap-2"><span className="text-[var(--brand)]">✓</span>Add at least three clear services.</li><li className="flex gap-2"><span className="text-[var(--brand)]">✓</span>Keep your availability up to date.</li><li className="flex gap-2"><span className="text-[var(--brand)]">✓</span>Respond quickly to new messages.</li><li className="flex gap-2"><span className="text-[var(--brand)]">✓</span>Ask completed customers for a review.</li></ul></Card></div></ProviderShell>;
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) { return <Card className="p-5"><div className="flex items-center gap-2 text-muted">{icon}<span className="text-xs font-bold">{label}</span></div><p className="mt-4 text-3xl font-black">{value}</p></Card>; }
function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) { return <div><div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{label}</span><span className="font-black">{value}</span></div><div className="h-3 overflow-hidden rounded-full bg-[#edf1ef]"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(value ? 4 : 0, (value / max) * 100)}%` }} /></div></div>; }
