import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { requireUser } from "@/modules/auth/session";
import { getConversationForUser, markConversationRead } from "@/modules/messages/service";
import { Avatar, Card } from "@/components/ui/primitives";
import { MessageComposer } from "@/components/messages/MessageComposer";
import { RealtimeMessages } from "@/components/messages/RealtimeMessages";
import { LinkButton } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { localePath } from "@/components/layout/path";

export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: { params: Promise<{ locale: Locale; id: string }> }) {
  const { locale, id } = await params;
  const t = await getDictionary(locale);
  const user = await requireUser(`/messages/${id}`);
  const conversation = await getConversationForUser(id, { id: user.id, role: user.role, providerProfile: user.providerProfile });
  if (!conversation) notFound();
  await markConversationRead(id, { id: user.id, role: user.role, providerProfile: user.providerProfile });
  const isProvider = user.providerProfile?.id === conversation.providerId;
  const other = isProvider ? conversation.customer : conversation.provider.user;
  return <div className="container-shell max-w-4xl py-5 sm:py-8"><div className="mb-4 flex items-center gap-3"><LinkButton href={localePath(locale, "/messages")} variant="ghost" size="sm" className="px-2"><ArrowLeft size={18} /></LinkButton><div className="flex min-w-0 flex-1 items-center gap-3"><Avatar name={other.name} src={other.avatar} size="sm" /><div className="min-w-0"><h1 className="truncate font-extrabold">{other.name}</h1><p className="text-xs text-muted">{t["messages.online"]}</p></div></div></div>{conversation.booking && <Card className="mb-4 flex items-center gap-3 bg-[#eaf5ee] p-3.5"><CalendarDays size={17} className="shrink-0 text-[var(--brand)]" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold">{conversation.booking.service.name}</p><p className="text-xs text-muted">{formatDateTime(conversation.booking.scheduledAt, locale)}</p></div><Link href={localePath(locale, `/bookings/${conversation.booking.id}`)} className="text-xs font-bold text-[var(--brand)]">{t["booking.manage"]}</Link></Card>}<div className="card flex min-h-[65vh] flex-col overflow-hidden"><RealtimeMessages locale={locale} conversationId={conversation.id} currentUserId={user.id} initialMessages={conversation.messages.map((message) => ({ ...message, createdAt: message.createdAt.toISOString(), readAt: message.readAt?.toISOString() ?? null }))} /><MessageComposer locale={locale} conversationId={conversation.id} /></div></div>;
}
