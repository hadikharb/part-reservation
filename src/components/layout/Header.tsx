import Link from "next/link";
import { Bell, ChevronDown, Menu, Plus, Search, UserRound } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { getCurrentUser } from "@/modules/auth/session";
import { getUnreadNotificationCount } from "@/modules/notifications/service";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { LinkButton } from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import { localePath } from "./path";

export async function Header({ locale }: { locale: Locale }) {
  const dictionary = await getDictionary(locale);
  let user = null;
  let unread = 0;
  try {
    user = await getCurrentUser();
    if (user) unread = await getUnreadNotificationCount(user.id);
  } catch {
    // Public pages remain useful while a local database is being provisioned.
  }
  const home = localePath(locale);
  const links = [
    { href: localePath(locale, "/search"), label: dictionary["nav.search"] },
    ...(user?.role === "PROVIDER" ? [{ href: localePath(locale, "/provider"), label: dictionary["nav.dashboard"] }] : []),
    ...(user?.role === "ADMIN" ? [{ href: localePath(locale, "/admin"), label: dictionary["nav.admin"] }] : []),
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-white/90 backdrop-blur-xl">
      <div className="container-shell flex h-[4.5rem] items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link href={home} className="flex items-center gap-2.5" aria-label={dictionary["app.name"]}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand)] text-lg font-black text-white">T</span>
            <span className="text-xl font-black tracking-tight">{dictionary["app.name"]}</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label={dictionary["nav.primary"]}>
            {links.map((link) => <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-sm font-semibold text-muted transition hover:bg-[var(--brand-soft)] hover:text-[var(--brand-dark)]">{link.label}</Link>)}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <Link href={localePath(locale, "/search")} className="btn btn-ghost hidden h-10 w-10 p-0 sm:inline-flex" aria-label={dictionary["common.search"]}><Search size={18} /></Link>
          <div className="hidden sm:block"><LocaleSwitcher locale={locale} labels={{ en: "English", fr: "Français", ar: "العربية" }} /></div>
          {user ? (
            <>
              {user.role === "CUSTOMER" && <LinkButton href={localePath(locale, "/bookings")} variant="primary" size="sm" className="hidden sm:inline-flex"><Plus size={15} />{dictionary["nav.bookings"]}</LinkButton>}
              <Link href={localePath(locale, "/notifications")} className="relative hidden h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-[#f0f3f1] sm:inline-flex" aria-label={dictionary["nav.messages"]}>
                <Bell size={18} />
                {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-black text-white">{Math.min(unread, 99)}</span>}
              </Link>
              <details className="relative">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl p-1.5 hover:bg-[#f0f3f1]">
                  <Avatar name={user.name} src={user.avatar} size="sm" />
                  <ChevronDown size={14} className="hidden text-muted sm:block" />
                </summary>
                <div className="absolute end-0 top-12 w-48 rounded-2xl border border-[var(--line)] bg-white p-2 shadow-xl">
                  <div className="border-b border-[var(--line)] px-3 py-2"><p className="truncate text-sm font-bold">{user.name}</p><p className="truncate text-xs text-muted">{user.email}</p></div>
                  <Link href={localePath(locale, user.role === "PROVIDER" ? "/provider/profile" : "/profile")} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#f0f3f1]"><UserRound size={15} />{dictionary["nav.profile"]}</Link>
                  {user.role === "CUSTOMER" && <Link href={localePath(locale, "/messages")} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#f0f3f1]"><Bell size={15} />{dictionary["nav.messages"]}</Link>}
                  <form action="/api/auth/logout" method="post"><button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm font-semibold text-[var(--danger)] hover:bg-[#fff0f0]">{dictionary["common.signOut"]}</button></form>
                </div>
              </details>
            </>
          ) : (
            <>
              <LinkButton href={localePath(locale, "/login")} variant="ghost" size="sm" className="hidden sm:inline-flex">{dictionary["common.signIn"]}</LinkButton>
              <LinkButton href={localePath(locale, "/register")} variant="primary" size="sm">{dictionary["common.getStarted"]}</LinkButton>
            </>
          )}
          <details className="relative md:hidden">
            <summary className="btn btn-ghost h-10 w-10 p-0" aria-label={dictionary["common.menu"]}><Menu size={20} /></summary>
            <div className="absolute end-0 top-12 w-52 rounded-2xl border border-[var(--line)] bg-white p-2 shadow-xl">
              {links.map((link) => <Link key={link.href} href={link.href} className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#f0f3f1]">{link.label}</Link>)}
              <Link href={localePath(locale, "/messages")} className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#f0f3f1]">{dictionary["nav.messages"]}</Link><div className="mt-1 border-t border-[var(--line)] pt-1"><LocaleSwitcher locale={locale} labels={{ en: "English", fr: "Français", ar: "العربية" }} /></div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

