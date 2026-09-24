import Link from "next/link";
import { CalendarDays, Home, MessageCircle, Search, UserRound } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { localePath } from "./path";

export async function BottomNav({ locale, role = "CUSTOMER" }: { locale: Locale; role?: string }) {
  const dictionary = await getDictionary(locale);
  const items = role === "PROVIDER"
    ? [
        { href: localePath(locale), label: dictionary["nav.home"], icon: Home },
        { href: localePath(locale, "/provider"), label: dictionary["nav.dashboard"], icon: CalendarDays },
        { href: localePath(locale, "/messages"), label: dictionary["nav.messages"], icon: MessageCircle },
        { href: localePath(locale, "/provider/profile"), label: dictionary["nav.profile"], icon: UserRound },
      ]
    : [
        { href: localePath(locale), label: dictionary["nav.home"], icon: Home },
        { href: localePath(locale, "/search"), label: dictionary["nav.search"], icon: Search },
        { href: localePath(locale, "/bookings"), label: dictionary["nav.bookings"], icon: CalendarDays },
        { href: localePath(locale, "/messages"), label: dictionary["nav.messages"], icon: MessageCircle },
      ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-white/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl md:hidden" aria-label="Mobile navigation">
      <div className="mx-auto flex max-w-lg justify-around">
        {items.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="flex min-w-16 flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-bold text-muted"><Icon size={19} /><span>{label}</span></Link>)}
      </div>
    </nav>
  );
}
