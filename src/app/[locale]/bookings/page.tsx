import Link from "next/link";
import { CalendarDays, ChevronRight, Plus } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { getCurrentUser } from "@/modules/auth/session";
import { getCustomerBookings } from "@/modules/bookings/service";
import { BookingStatusBadge } from "@/components/booking/BookingStatusBadge";
import { LinkButton } from "@/components/ui/button";
import { Avatar, Card } from "@/components/ui/primitives";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { localePath } from "@/components/layout/path";

export const dynamic = "force-dynamic";

export default async function BookingsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getDictionary(locale);
  let bookings: Awaited<ReturnType<typeof getCustomerBookings>> = [];
  try { const user = await getCurrentUser(); if (user?.role === "CUSTOMER") bookings = await getCustomerBookings(user.id); } catch (error) { console.error("bookings.list", error); return <div className="container-shell py-16"><ErrorState title={t["error.genericTitle"]} body={t["error.genericBody"]} /></div>; }
  return <div className="container-shell py-8 sm:py-12"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="eyebrow">{t["nav.bookings"]}</p><h1 className="mt-2 text-3xl font-black tracking-tight">{t["nav.bookings"]}</h1><p className="mt-2 text-sm text-muted">{bookings.length} total</p></div><LinkButton href={localePath(locale, "/search")}><Plus size={16} />{t["common.search"]}</LinkButton></div>{bookings.length ? <div className="mt-8 space-y-3">{bookings.map((booking) => <Link key={booking.id} href={localePath(locale, `/bookings/${booking.id}`)}><Card className="card-hover flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"><div className="flex min-w-0 flex-1 items-center gap-3"><Avatar name={booking.provider.businessName} src={booking.provider.user.avatar} size="md" /><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="truncate font-extrabold">{booking.service.name}</h2><BookingStatusBadge status={booking.status} locale={locale} /></div><p className="mt-1 truncate text-sm text-muted">{booking.provider.businessName}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted"><span className="inline-flex items-center gap-1"><CalendarDays size={13} />{formatDateTime(booking.scheduledAt, locale)}</span><span className="font-bold text-[var(--brand-dark)]">{formatMoney(Number(booking.total), locale)}</span></div></div></div><ChevronRight size={19} className="hidden text-muted sm:block" /></Card></Link>)}</div> : <div className="mt-10"><EmptyState title={t["common.empty"]} body="When you book a service, it will appear here." action={<LinkButton href={localePath(locale, "/search")}>{t["common.search"]}</LinkButton>} /></div>}</div>;
}
