"use client";

import { useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Star } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getClientDictionary } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { FieldError, FormMessage, Textarea } from "@/components/ui/form";
import { ReviewImageUploader } from "@/components/reviews/ReviewImageUploader";
import { createReviewAction, type ReviewActionState } from "@/modules/reviews/actions";

function Submit({ label }: { label: string }) { const { pending } = useFormStatus(); return <Button type="submit" disabled={pending}>{pending ? "…" : label}</Button>; }

export function ReviewForm({ locale, bookingId }: { locale: Locale; bookingId: string }) {
  const t = getClientDictionary(locale);
  const [rating, setRating] = useState(5);
  const [state, action] = useActionState(createReviewAction, { status: "idle" } as ReviewActionState);
  return <form action={action} className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6"><input type="hidden" name="bookingId" value={bookingId} /><input type="hidden" name="rating" value={rating} /><h2 className="text-lg font-black">{t["review.title"]}</h2><div className="mt-4"><p className="label">{t["review.stars"]}</p><div className="flex gap-1" role="radiogroup" aria-label={t["review.stars"]}>{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" onClick={() => setRating(value)} className="rounded-lg p-1" aria-label={`${value} / 5`} aria-pressed={rating === value}><Star size={27} className={value <= rating ? "fill-[var(--accent)] text-[var(--accent)]" : "text-[#cbd4ce]"} /></button>)}</div></div><div className="mt-4"><label className="label" htmlFor="reviewText">{t["review.text"]}</label><Textarea id="reviewText" name="text" minLength={10} maxLength={1500} required /><FieldError>{state.fieldErrors?.text?.[0]}</FieldError></div><ReviewImageUploader bookingId={bookingId} />{state.message && <div className="mt-3"><FormMessage error={state.status === "error"}>{state.message}</FormMessage></div>}<div className="mt-5"><Submit label={t["review.submit"]} /></div></form>;
}
