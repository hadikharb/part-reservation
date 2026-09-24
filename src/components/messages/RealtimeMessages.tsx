"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CheckCheck, Clock3 } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getClientDictionary } from "@/i18n/client";
import { formatDateTime } from "@/lib/utils";
import { Avatar } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type MessageItem = {
  id: string;
  text: string | null;
  kind: "TEXT" | "IMAGE" | "SYSTEM";
  attachmentUrl: string | null;
  readAt: string | Date | null;
  createdAt: string | Date;
  sender: { id: string; name: string; avatar: string | null };
};

export function RealtimeMessages({ locale, conversationId, initialMessages, currentUserId }: { locale: Locale; conversationId: string; initialMessages: MessageItem[]; currentUserId: string }) {
  const t = getClientDictionary(locale);
  const [messages, setMessages] = useState(initialMessages);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const last = messages.at(-1)?.createdAt;
        const query = last ? `&since=${encodeURIComponent(new Date(last).toISOString())}` : "";
        const response = await fetch(`/api/messages?conversationId=${conversationId}${query}`, { cache: "no-store" });
        if (!response.ok) return;
        const result = (await response.json()) as { messages: MessageItem[] };
        if (active && result.messages.length) setMessages((current) => [...current, ...result.messages]);
      } catch { /* polling retries on the next interval */ }
    };
    const timer = window.setInterval(poll, 4000);
    return () => { active = false; window.clearInterval(timer); };
  }, [conversationId, messages]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);
  return <div className="flex-1 space-y-3 overflow-y-auto bg-[#f7f9f8] p-4 sm:p-6">
    {messages.length ? messages.map((message) => {
      const mine = message.sender.id === currentUserId;
      return <div key={message.id} className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start")}>
        {!mine && <Avatar name={message.sender.name} src={message.sender.avatar} size="sm" />}
        <div className={cn("max-w-[82%] sm:max-w-[65%]", mine ? "items-end" : "items-start")}>
          <div className={cn("rounded-2xl px-3.5 py-2.5 text-sm leading-6 shadow-sm", mine ? "rounded-br-md bg-[var(--brand)] text-white" : "rounded-bl-md bg-white text-[var(--foreground)]")}>
            {message.kind === "IMAGE" && message.attachmentUrl && <Image src={message.attachmentUrl} alt={t["common.photos"]} width={320} height={240} className="mb-2 h-auto max-h-48 w-auto rounded-xl object-cover" unoptimized />}
            {message.text}
          </div>
          <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-muted">{formatDateTime(message.createdAt, locale)}{message.readAt ? <CheckCheck size={12} className="text-[var(--brand)]" /> : <Clock3 size={11} />}</p>
        </div>
      </div>;
    }) : <div className="flex h-full items-center justify-center text-sm text-muted">{t["messages.empty"]}</div>}
    <div ref={endRef} />
  </div>;
}
