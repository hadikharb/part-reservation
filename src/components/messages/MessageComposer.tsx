"use client";

import { useState } from "react";
import { ImagePlus, Send } from "lucide-react";

import type { Locale } from "@/config/i18n";
import { getClientDictionary } from "@/i18n/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { sendMessageAction } from "@/modules/messages/actions";

export function MessageComposer({ locale, conversationId }: { locale: Locale; conversationId: string }) {
  const t = getClientDictionary(locale);
  const toast = useToast();
  const [attachmentUrl, setAttachmentUrl] = useState<string>();
  const [uploading, setUploading] = useState(false);
  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("scope", "messages");
      body.append("resourceId", conversationId);
      const response = await fetch("/api/uploads", { method: "POST", body });
      if (response.ok) { setAttachmentUrl(((await response.json()) as { url: string }).url); toast.push(t["common.photos"]); }
      else toast.push(t["common.error"], "error");
    } finally { setUploading(false); }
  }
  return <form action={sendMessageAction} className="flex items-end gap-2 border-t border-[var(--line)] bg-white p-3 sm:p-4">
    <input type="hidden" name="conversationId" value={conversationId} />
    {attachmentUrl && <input type="hidden" name="attachmentUrl" value={attachmentUrl} />}
    <label className="btn btn-ghost h-11 w-11 shrink-0 cursor-pointer p-0" title={t["messages.attachment"]}><ImagePlus size={19} /><input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => upload(event.target.files?.[0])} disabled={uploading} /></label>
    <Input name="text" placeholder={t["messages.placeholder"]} maxLength={4000} className="min-h-11 flex-1" />
    <Button type="submit" className="h-11 w-11 shrink-0 p-0" aria-label={t["common.send"]}><Send size={18} /></Button>
  </form>;
}
