import Link from "next/link";
import { Bell, Check } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { db } from "@/lib/db";
import { requireUser } from "@/modules/auth/session";
import { markNotificationsReadAction } from "@/modules/notifications/actions";
import { PushButton } from "@/components/notifications/PushButton";
import { Button } from "@/components/ui/button";
import { Card, Badge } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/states";
import { formatDateTime } from "@/lib/utils";
import { localePath } from "@/components/layout/path";

export const dynamic = "force-dynamic";

export default async function NotificationsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params; const t = await getDictionary(locale); const user = await requireUser("/notifications"); const notifications = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return <div className="container-shell max-w-3xl py-8 sm:py-12"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="eyebrow">{t["app.name"]}</p><h1 className="mt-2 text-3xl font-black">Notifications</h1><p className="mt-2 text-sm text-muted">Stay up to date with your Taski activity.</p></div><div className="flex gap-2"><PushButton /><form action={markNotificationsReadAction}><Button type="submit" variant="secondary" size="sm"><Check size={15} />Mark all read</Button></form></div></div>{notifications.length ? <div className="mt-8 space-y-2">{notifications.map((notification) => <Card key={notification.id} className={`flex items-start gap-3 p-4 ${notification.readAt ? "opacity-70" : "border-[var(--brand)]/30 bg-[#fbfffc]"}`}><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-dark)]"><Bell size={17} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-extrabold">{notification.title}</p>{!notification.readAt && <Badge tone="green">New</Badge>}</div><p className="mt-1 text-sm leading-6 text-muted">{notification.body}</p><p className="mt-1 text-[11px] text-muted">{formatDateTime(notification.createdAt, locale)}</p></div>{typeof notification.data === "object" && notification.data && "url" in notification.data && <Link href={localePath(locale, String(notification.data.url))} className="text-xs font-bold text-[var(--brand)]">Open</Link>}</Card>)}</div> : <div className="mt-8"><EmptyState title={t["common.empty"]} body="You are all caught up." /></div>}</div>;
}
