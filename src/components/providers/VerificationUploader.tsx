"use client";

import { useState } from "react";

import { Input } from "@/components/ui/form";

export function VerificationUploader({ label }: { label: string }) {
  const [url, setUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try { const body = new FormData(); body.append("file", file); body.append("scope", "verifications"); const response = await fetch("/api/uploads", { method: "POST", body }); if (response.ok) setUrl(((await response.json()) as { url: string }).url); } finally { setUploading(false); }
  }
  return <div><Input type="hidden" name="documentUrl" value={url} /><label className="btn btn-secondary cursor-pointer"><input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => upload(event.target.files?.[0])} disabled={uploading} />{uploading ? "Uploading…" : label}</label>{url && <p className="mt-2 text-xs font-bold text-[var(--brand)]">Document ready</p>}</div>;
}
