import Link from "next/link";
import { MessageCircle } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { formatDateTime } from "@/lib/utils";
import { Avatar, Badge } from "@/components/ui/primitives";
import { localePath } from "@/components/layout/path";

type ConversationListItem = {
  id: string;
  lastMessageAt: Date | string;
  customer: { name: string; avatar: string | null };
  provider: { user: { name: string; avatar: string | null } };
  messages: Array<{ text: string | null }>;
  booking?: { service?: { name?: string } | null } | null;
  _count: { messages: number };
};

export async function ConversationList({ locale, conversations, role }: { locale: Locale; conversations: ConversationListItem[]; role: string }) {
  const t = await getDictionary(locale);
  if (!conversations.length) return <div className="card flex flex-col items-center px-6 py-16 text-center"><MessageCircle className="mb-3 text-[var(--brand)]" size={30} /><p className="font-bold">{t["messages.empty"]}</p></div>;
  return <div className="space-y-2">{conversations.map((conversation) => {
    const other = role === "PROVIDER" ? conversation.customer : conversation.provider.user;
    return <Link key={conversation.id} href={localePath(locale, `/messages/${conversation.id}`)} className="card card-hover flex items-center gap-3 p-3.5"><Avatar name={other.name} src={other.avatar} size="md" /><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate font-extrabold">{other.name}</p><span className="shrink-0 text-[10px] text-muted">{formatDateTime(conversation.lastMessageAt, locale)}</span></div><p className="mt-1 truncate text-sm text-muted">{conversation.messages[0]?.text ?? conversation.booking?.service?.name ?? "—"}</p></div>{conversation._count.messages > 0 && <Badge tone="green">{conversation._count.messages}</Badge>}</Link>;
  })}</div>;
}
