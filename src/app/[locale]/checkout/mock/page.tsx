import { notFound } from "next/navigation";
import { CheckCircle2, CreditCard, ShieldCheck } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { db } from "@/lib/db";
import { requireProvider } from "@/modules/auth/session";
import { activateMockPaymentAction } from "@/modules/subscriptions/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MockCheckoutPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<{ payment?: string }> }) {
  const { locale } = await params; const { payment: paymentId } = await searchParams; const t = await getDictionary(locale); const user = await requireProvider("/checkout/mock"); if (!paymentId) notFound();
  const payment = await db.payment.findFirst({ where: { id: paymentId, userId: user.id, kind: "SUBSCRIPTION" }, include: { subscription: { include: { provider: { select: { businessName: true } } } } } });
  if (!payment?.subscription) notFound();
  return <div className="container-shell flex min-h-[70vh] items-center justify-center py-10"><Card className="w-full max-w-lg p-6 sm:p-8"><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf2ff] text-[#245da8]"><CreditCard size={24} /></div><div><p className="eyebrow">Taski Pro</p><h1 className="text-2xl font-black">Test checkout</h1></div></div><div className="mt-7 rounded-2xl bg-[#f7f9f8] p-4"><div className="flex justify-between text-sm"><span className="text-muted">Plan</span><span className="font-bold">{payment.subscription.plan}</span></div><div className="mt-2 flex justify-between text-sm"><span className="text-muted">Provider</span><span className="font-bold">{payment.subscription.provider.businessName}</span></div><div className="my-3 h-px bg-[var(--line)]" /><div className="flex justify-between font-black"><span>Total</span><span>{formatMoney(Number(payment.amount), locale)}</span></div></div><div className="mt-5 flex items-start gap-2 rounded-xl bg-[#eaf5ee] p-3 text-xs leading-5 text-[#4f6d59]"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-[var(--brand)]" />Development adapter only. No card is charged. Production deployments must configure a real payment provider and webhook verification.</div><form action={activateMockPaymentAction} className="mt-6"><input type="hidden" name="paymentId" value={payment.id} /><Button type="submit" className="w-full"><CheckCircle2 size={17} />Activate test subscription</Button></form><p className="mt-4 text-center text-xs text-muted">{t["app.name"]}</p></Card></div>;
}
