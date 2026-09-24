import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { db } from "@/lib/db";
import { requireProvider } from "@/modules/auth/session";
import { transitionBookingAction } from "@/modules/bookings/actions";
import { ProviderShell } from "@/components/layout/ProviderShell";
import { BookingStatusBadge } from "@/components/booking/BookingStatusBadge";
import { Button } from "@/components/ui/button";
import { Avatar, Card } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/states";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { localePath } from "@/components/layout/path";

export const dynamic = "force-dynamic";

export default async function ProviderBookingsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params; const t = await getDictionary(locale); const user = await requireProvider("/provider/bookings");
  const bookings = await db.booking.findMany({ where: { providerId: user.provider.id }, include: { customer: { select: { name: true, avatar: true } }, service: true }, orderBy: { scheduledAt: "desc" }, take: 100 });
  return <ProviderShell locale={locale} active="bookings"><div><p className="eyebrow">{t["nav.bookings"]}</p><h1 className="mt-2 text-3xl font-black">Booking requests</h1><p className="mt-2 text-sm text-muted">Accept, decline, and keep your schedule up to date.</p></div>{bookings.length ? <div className="mt-8 space-y-3">{bookings.map((booking) => <Card key={booking.id} className="p-4"><div className="flex flex-col gap-4 sm:flex-row sm:items-center"><Avatar name={booking.customer.name} src={booking.customer.avatar} size="md" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Link href={localePath(locale, `/bookings/${booking.id}`)} className="font-extrabold hover:text-[var(--brand)]">{booking.service.name}</Link><BookingStatusBadge status={booking.status} locale={locale} /></div><p className="mt-1 text-sm text-muted">{booking.customer.name} · {formatDateTime(booking.scheduledAt, locale)}</p><p className="mt-1 text-sm font-bold text-[var(--brand-dark)]">{formatMoney(Number(booking.total), locale)}</p></div>{booking.status === "PENDING" && <div className="flex gap-2"><form action={transitionBookingAction}><input type="hidden" name="bookingId" value={booking.id} /><input type="hidden" name="action" value="accept" /><Button type="submit" size="sm"><CheckCircle2 size={14} />{t["booking.accept"]}</Button></form><form action={transitionBookingAction}><input type="hidden" name="bookingId" value={booking.id} /><input type="hidden" name="action" value="reject" /><Button type="submit" size="sm" variant="danger"><XCircle size={14} />{t["booking.reject"]}</Button></form></div>}</div></Card>)}</div> : <div className="mt-8"><EmptyState title={t["dashboard.noBookings"]} /></div>}</ProviderShell>;
}
