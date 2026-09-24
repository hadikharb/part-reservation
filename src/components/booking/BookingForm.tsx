"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { CalendarDays, ImagePlus, LoaderCircle, MapPin } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getClientDictionary } from "@/i18n/client";
import { formatMoney } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/button";
import { FieldError, FormMessage, Input, Textarea } from "@/components/ui/form";
import { createBookingAction, type BookingActionState } from "@/modules/bookings/actions";

const initialState: BookingActionState = { status: "idle" };

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending} className="w-full">{pending && <LoaderCircle size={17} className="animate-spin" />}{pending ? "…" : label}</Button>;
}

export function BookingForm({ locale, serviceId, price, fee, total, serviceName, minDate, maxDate }: { locale: Locale; serviceId: string; price: number; fee: number; total: number; serviceName: string; minDate: string; maxDate: string }) {
  const t = getClientDictionary(locale);
  const toast = useToast();
  const [state, action] = useActionState(createBookingAction, initialState);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [attachmentUrls, setAttachmentUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();
    fetch(`/api/bookings/slots?serviceId=${encodeURIComponent(serviceId)}&date=${encodeURIComponent(date)}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("slots")))
      .then((result: { slots: string[] }) => setSlots(result.slots))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
    return () => controller.abort();
  }, [date, serviceId]);

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files).slice(0, 3 - attachmentUrls.length)) {
        const body = new FormData();
        body.append("file", file);
        body.append("scope", "bookings");
        const response = await fetch("/api/uploads", { method: "POST", body });
        if (!response.ok) { toast.push(t["common.error"], "error"); continue; }
        const result = (await response.json()) as { url: string };
        setAttachmentUrls((current) => [...current, result.url].slice(0, 3));
        toast.push(t["common.photos"]);
      }
    } finally {
      setUploading(false);
    }
  }

  return <form action={action} className="space-y-5">
    <input type="hidden" name="serviceId" value={serviceId} />
    {attachmentUrls.map((url) => <input key={url} type="hidden" name="attachmentUrls" value={url} />)}
    {state.message && <FormMessage error={state.status === "error"}>{state.message}</FormMessage>}
    <div className="rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2"><CalendarDays size={18} className="text-[var(--brand)]" /><h2 className="font-extrabold">{t["booking.selectDate"]}</h2></div>
      <Input type="date" name="date" value={date} min={minDate} max={maxDate} onChange={(event) => { const nextDate = event.target.value; setDate(nextDate); setSlots([]); setSlotsLoading(Boolean(nextDate)); }} required aria-label={t["booking.selectDate"]} />
      <div className="mt-4"><p className="label">{t["booking.selectTime"]}</p>{slotsLoading ? <div className="flex items-center gap-2 text-sm text-muted"><LoaderCircle size={16} className="animate-spin" />{t["common.loading"]}</div> : slots.length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{slots.map((slot) => <label key={slot} className="cursor-pointer"><input type="radio" name="scheduledAt" value={slot} required className="peer sr-only" /><span className="block rounded-xl border border-[var(--line)] px-3 py-2.5 text-center text-sm font-bold transition peer-checked:border-[var(--brand)] peer-checked:bg-[var(--brand-soft)] peer-checked:text-[var(--brand-dark)]">{new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : `${locale}-TN`, { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Tunis" }).format(new Date(slot))}</span></label>)}</div> : date ? <p className="rounded-xl bg-[#f7f9f8] px-3 py-3 text-sm text-muted">{t["booking.noSlots"]}</p> : <p className="text-sm text-muted">{t["booking.selectDate"]}</p>}</div>
    </div>
    <div className="rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2"><MapPin size={18} className="text-[var(--brand)]" /><h2 className="font-extrabold">{t["booking.address"]}</h2></div>
      <Input name="address" placeholder="Street, neighborhood, city" required minLength={8} autoComplete="street-address" aria-label={t["booking.address"]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Input name="latitude" type="number" step="any" placeholder="Latitude (optional)" aria-label="Latitude" /><Input name="longitude" type="number" step="any" placeholder="Longitude (optional)" aria-label="Longitude" /></div>
    </div>
    <div className="rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5"><label className="label" htmlFor="customerNote">{t["booking.note"]} <span className="font-normal text-muted">({t["common.optional"]})</span></label><Textarea id="customerNote" name="customerNote" placeholder={t["booking.notePlaceholder"]} maxLength={1500} /><FieldError>{state.fieldErrors?.customerNote?.[0]}</FieldError><div className="mt-4"><label className="btn btn-secondary cursor-pointer"><ImagePlus size={16} />{uploading ? t["common.loading"] : t["messages.attachment"]}<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={uploading || attachmentUrls.length >= 3} onChange={(event) => uploadFiles(event.target.files)} /></label>{attachmentUrls.length > 0 && <p className="mt-2 text-xs font-semibold text-[var(--brand-dark)]">{attachmentUrls.length}/3 {t["common.photos"].toLowerCase()}</p>}</div></div>
    <div className="rounded-2xl border border-[var(--brand)]/20 bg-[var(--brand-soft)] p-4 sm:p-5"><h2 className="font-extrabold">{t["booking.breakdown"]}</h2><div className="mt-3 space-y-2 text-sm"><div className="flex justify-between"><span className="text-muted">{t["booking.servicePrice"]} · {serviceName}</span><span>{formatMoney(price, locale)}</span></div><div className="flex justify-between"><span className="text-muted">{t["booking.platformFee"]}</span><span>{formatMoney(fee, locale)}</span></div><div className="my-3 h-px bg-[var(--brand)]/15" /><div className="flex justify-between text-base font-black"><span>{t["booking.total"]}</span><span>{formatMoney(total, locale)}</span></div></div></div>
    <Submit label={t["booking.confirm"]} />
  </form>;
}
