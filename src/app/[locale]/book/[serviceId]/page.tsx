import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, MapPin } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { getBookingService, quoteBooking } from "@/modules/bookings/service";
import { formatMoney } from "@/lib/utils";
import { BookingForm } from "@/components/booking/BookingForm";
import { LinkButton } from "@/components/ui/button";
import { Avatar, Card, Rating } from "@/components/ui/primitives";
import { localePath } from "@/components/layout/path";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ serviceId: string }> }): Promise<Metadata> {
  const { serviceId } = await params;
  const service = await getBookingService(serviceId);
  return { title: service ? `Book ${service.name}` : "Book a service" };
}

export default async function BookServicePage({ params }: { params: Promise<{ locale: Locale; serviceId: string }> }) {
  const { locale, serviceId } = await params;
  const t = await getDictionary(locale);
  let service: Awaited<ReturnType<typeof getBookingService>> = null;
  let quote: Awaited<ReturnType<typeof quoteBooking>> | null = null;
  try { service = await getBookingService(serviceId); if (service) quote = await quoteBooking(serviceId); } catch (error) { console.error("booking.service", error); }
  if (!service || !quote) notFound();
  const minDate = new Date().toISOString().slice(0, 10);
  const maxDateValue = new Date();
  maxDateValue.setDate(maxDateValue.getDate() + 90);
  const maxDate = maxDateValue.toISOString().slice(0, 10);
  return <div className="container-shell py-7 sm:py-12"><LinkButton href={localePath(locale, `/providers/${service.provider.slug}`)} variant="ghost" size="sm" className="mb-6"><ArrowLeft size={16} />{t["common.back"]}</LinkButton><div className="grid gap-8 lg:grid-cols-[1fr_360px]"><div><div className="mb-7"><p className="eyebrow">{t["booking.title"]}</p><h1 className="mt-2 text-3xl font-black tracking-tight">{service.name}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{service.description}</p></div><BookingForm locale={locale} serviceId={service.id} serviceName={service.name} price={Number(quote.price)} fee={Number(quote.platformFee)} total={Number(quote.total)} minDate={minDate} maxDate={maxDate} /></div><aside className="space-y-4"><Card className="p-5"><div className="flex items-center gap-3"><Avatar name={service.provider.businessName} src={service.provider.user.avatar} size="md" /><div className="min-w-0"><div className="flex items-center gap-1.5"><p className="truncate font-extrabold">{service.provider.businessName}</p>{service.provider.verified && <BadgeCheck size={16} className="shrink-0 text-[var(--brand)]" />}</div><p className="text-xs text-muted">{service.provider.profession}</p></div></div><div className="mt-4 flex items-center gap-3 text-xs"><Rating value={Number(service.provider.rating)} count={service.provider.reviewCount} label={t["common.rating"]} /><span className="text-muted">{service.provider.completedJobs} {t["common.completedJobs"].toLowerCase()}</span></div><Link href={localePath(locale, `/providers/${service.provider.slug}`)} className="mt-4 block text-xs font-bold text-[var(--brand)] hover:underline">{t["provider.about"]}</Link></Card><Card className="p-5"><h2 className="font-extrabold">{t["booking.breakdown"]}</h2><div className="mt-4 space-y-2 text-sm"><div className="flex justify-between"><span className="text-muted">{t["booking.servicePrice"]}</span><span>{formatMoney(Number(quote.price), locale)}</span></div><div className="flex justify-between"><span className="text-muted">{t["booking.platformFee"]}</span><span>{formatMoney(Number(quote.platformFee), locale)}</span></div><div className="my-3 h-px bg-[var(--line)]" /><div className="flex justify-between font-black"><span>{t["booking.total"]}</span><span className="text-[var(--brand-dark)]">{formatMoney(Number(quote.total), locale)}</span></div></div></Card><div className="flex items-start gap-2 rounded-2xl bg-[#eaf5ee] p-4 text-xs leading-5 text-[#4f6d59]"><MapPin size={16} className="mt-0.5 shrink-0 text-[var(--brand)]" />{t["provider.serviceArea"]}: {service.provider.serviceArea.join(", ")}</div></aside></div></div>;
}
