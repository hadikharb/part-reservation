import Link from "next/link";
import { redirect } from "next/navigation";
import { Heart, LogOut, Settings, UserRound } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { db } from "@/lib/db";
import { updateUserProfileAction } from "@/modules/users/actions";
import { requireUser } from "@/modules/auth/session";
import { getUnreadNotificationCount } from "@/modules/notifications/service";
import { Avatar, Card } from "@/components/ui/primitives";
import { LinkButton } from "@/components/ui/button";
import { localePath } from "@/components/layout/path";

export const dynamic = "force-dynamic";

export default async function ProfilePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params; const t = await getDictionary(locale); const user = await requireUser("/profile");
  if (user.role === "PROVIDER") redirect(localePath(locale, "/provider/profile"));
  const [favorites, bookingCount, unread] = await Promise.all([db.favorite.findMany({ where: { userId: user.id }, include: { provider: true }, orderBy: { createdAt: "desc" }, take: 20 }), db.booking.count({ where: { customerId: user.id } }), getUnreadNotificationCount(user.id)]);
  return <div className="container-shell max-w-4xl py-8 sm:py-12"><div className="flex items-center gap-4"><Avatar name={user.name} src={user.avatar} size="xl" /><div><p className="eyebrow">{t["nav.profile"]}</p><h1 className="mt-1 text-3xl font-black">{user.name}</h1><p className="mt-1 text-sm text-muted">{user.email}</p></div></div><div className="mt-8 grid gap-4 sm:grid-cols-3"><Card className="p-5"><p className="text-2xl font-black">{bookingCount}</p><p className="mt-1 text-xs text-muted">{t["nav.bookings"]}</p></Card><Card className="p-5"><p className="text-2xl font-black">{favorites.length}</p><p className="mt-1 text-xs text-muted">Saved providers</p></Card><Card className="p-5"><p className="text-2xl font-black">{unread}</p><p className="mt-1 text-xs text-muted">Unread alerts</p></Card></div><Card className="mt-6 p-5 sm:p-6"><h2 className="font-extrabold">Account</h2><form action={updateUserProfileAction} className="mt-5 grid gap-3 sm:grid-cols-3"><div><label className="label" htmlFor="profile-name">Name</label><input className="input" id="profile-name" name="name" defaultValue={user.name} required /></div><div><label className="label" htmlFor="profile-phone">Phone</label><input className="input" id="profile-phone" name="phone" defaultValue={user.phone ?? ""} /></div><div><label className="label" htmlFor="profile-city">City</label><input className="input" id="profile-city" name="city" defaultValue={user.city ?? ""} /></div><div className="sm:col-span-3"><button className="btn btn-secondary" type="submit">Save profile</button></div></form><div className="mt-5 space-y-3 text-sm"><div className="flex items-center gap-3"><UserRound size={17} className="text-muted" /><span>{user.name}</span></div><div className="flex items-center gap-3"><Settings size={17} className="text-muted" /><span>{user.city ?? "Tunis"}</span></div><div className="flex items-center gap-3"><Heart size={17} className="text-muted" /><span>{favorites.length} saved providers</span></div></div><div className="mt-6 flex flex-wrap gap-2"><LinkButton href={localePath(locale, "/bookings")} variant="secondary">View bookings</LinkButton><LinkButton href={localePath(locale, "/notifications")} variant="secondary">View notifications</LinkButton><form action="/api/auth/logout" method="post"><button className="btn btn-danger" type="submit"><LogOut size={15} />{t["common.signOut"]}</button></form></div></Card>{favorites.length > 0 && <section className="mt-8"><h2 className="section-title">Saved providers</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{favorites.map((favorite) => <Link key={favorite.id} href={localePath(locale, `/providers/${favorite.provider.slug}`)}><Card className="card-hover flex items-center gap-3 p-4"><Avatar name={favorite.provider.businessName} size="sm" /><div><p className="font-extrabold">{favorite.provider.businessName}</p><p className="text-xs text-muted">{favorite.provider.profession}</p></div></Card></Link>)}</div></section>}</div>;
}
