import { formatMoney } from "@/lib/utils";
import { Card } from "@/components/ui/primitives";
import type { Locale } from "@/config/i18n";

export function BookingSummary({ locale, price, fee, total, serviceName }: { locale: Locale; price: number; fee: number; total: number; serviceName: string }) {
  return (
    <Card className="p-5">
      <h3 className="font-extrabold">{serviceName}</h3>
      <div className="mt-4 space-y-2 text-sm"><div className="flex justify-between"><span className="text-muted">Service</span><span>{formatMoney(price, locale)}</span></div><div className="flex justify-between"><span className="text-muted">Taski fee</span><span>{formatMoney(fee, locale)}</span></div><div className="my-3 h-px bg-[var(--line)]" /><div className="flex justify-between font-extrabold"><span>Total</span><span className="text-[var(--brand-dark)]">{formatMoney(total, locale)}</span></div></div>
    </Card>
  );
}
