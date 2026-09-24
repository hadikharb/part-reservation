import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { requireUser } from "@/modules/auth/session";
import { listConversations } from "@/modules/messages/service";
import { ConversationList } from "@/components/messages/ConversationList";

export const dynamic = "force-dynamic";

export default async function MessagesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getDictionary(locale);
  const user = await requireUser("/messages");
  const conversations = await listConversations({ id: user.id, role: user.role, providerProfile: user.providerProfile });
  return <div className="container-shell max-w-3xl py-8 sm:py-12"><p className="eyebrow">{t["app.name"]}</p><h1 className="mt-2 text-3xl font-black tracking-tight">{t["messages.title"]}</h1><p className="mt-2 text-sm text-muted">Keep every conversation in one secure place.</p><div className="mt-8"><ConversationList locale={locale} conversations={conversations} role={user.role} /></div></div>;
}
