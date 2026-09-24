import { Plus, Trash2 } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { db } from "@/lib/db";
import { requireProvider } from "@/modules/auth/session";
import { addAvailabilityAction, deleteAvailabilityAction } from "@/modules/providers/actions";
import { ProviderShell } from "@/components/layout/ProviderShell";
import { Button } from "@/components/ui/button";
import { Card, Badge } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

const times = Array.from({ length: 29 }, (_, index) => index * 30).map((minute) => ({ value: minute, label: `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}` }));

export default async function ProviderAvailabilityPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params; const t = await getDictionary(locale); const user = await requireProvider("/provider/availability");
  const availability = await db.availability.findMany({ where: { providerId: user.provider.id }, orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }] });
  return <ProviderShell locale={locale} active="availability"><div><p className="eyebrow">{t["dashboard.availability"]}</p><h1 className="mt-2 text-3xl font-black">When are you available?</h1><p className="mt-2 text-sm text-muted">Times use your local timezone: Africa/Tunis.</p></div><div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]"><Card className="p-5 sm:p-6"><div className="flex items-center justify-between"><h2 className="font-extrabold">Weekly hours</h2><Badge tone="green">{availability.filter((item) => item.isActive).length} active</Badge></div>{availability.length ? <div className="mt-5 space-y-2">{availability.map((item) => <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-[#f7f9f8] p-3"><span className="min-w-20 text-sm font-extrabold">{item.dayOfWeek}</span><span className="text-sm text-muted">{times.find((time) => time.value === item.startMinute)?.label} – {times.find((time) => time.value === item.endMinute)?.label}</span><form action={deleteAvailabilityAction} className="ms-auto"><input type="hidden" name="id" value={item.id} /><Button type="submit" size="sm" variant="danger"><Trash2 size={14} /></Button></form></div>)}</div> : <p className="mt-6 text-sm text-muted">No hours added yet.</p>}</Card><Card className="h-fit p-5 sm:p-6"><div className="flex items-center gap-2"><Plus size={18} className="text-[var(--brand)]" /><h2 className="font-extrabold">Add hours</h2></div><form action={addAvailabilityAction} className="mt-5 space-y-4"><div><label className="label" htmlFor="dayOfWeek">Day</label><select className="input" id="dayOfWeek" name="dayOfWeek"><option value="MONDAY">Monday</option><option value="TUESDAY">Tuesday</option><option value="WEDNESDAY">Wednesday</option><option value="THURSDAY">Thursday</option><option value="FRIDAY">Friday</option><option value="SATURDAY">Saturday</option><option value="SUNDAY">Sunday</option></select></div><div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="startMinute">Starts</label><select className="input" id="startMinute" name="startMinute">{times.slice(0, -1).map((time) => <option key={time.value} value={time.value}>{time.label}</option>)}</select></div><div><label className="label" htmlFor="endMinute">Ends</label><select className="input" id="endMinute" name="endMinute">{times.slice(1).map((time) => <option key={time.value} value={time.value}>{time.label}</option>)}</select></div></div><input type="hidden" name="isActive" value="true" /><Button type="submit" className="w-full">Add availability</Button></form></Card></div></ProviderShell>;
}
