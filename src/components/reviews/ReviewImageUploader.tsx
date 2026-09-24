"use client";

import Image from "next/image";
import { useState } from "react";
import { ImagePlus, X } from "lucide-react";

import { Input } from "@/components/ui/form";

export function ReviewImageUploader({ bookingId }: { bookingId: string }) {
  const [urls, setUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files).slice(0, 4 - urls.length)) {
        const body = new FormData();
        body.append("file", file);
        body.append("scope", "reviews");
        body.append("resourceId", bookingId);
        const response = await fetch("/api/uploads", { method: "POST", body });
        if (response.ok) { const result = (await response.json()) as { url: string }; setUrls((current) => [...current, result.url].slice(0, 4)); }
      }
    } finally { setUploading(false); }
  }
  return <div className="mt-4"><p className="label">Photos (optional)</p><div className="flex flex-wrap gap-2">{urls.map((url) => <div key={url} className="relative h-16 w-16 overflow-hidden rounded-lg"><Image src={url} alt="Review" width={128} height={128} className="h-full w-full object-cover" unoptimized /><button type="button" onClick={() => setUrls((current) => current.filter((item) => item !== url))} className="absolute end-1 top-1 rounded bg-black/60 p-0.5 text-white"><X size={12} /></button></div>)}<label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-[var(--line)] text-muted hover:border-[var(--brand)]"><ImagePlus size={18} /><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => upload(event.target.files)} disabled={uploading || urls.length >= 4} /></label></div>{urls.map((url) => <Input key={url} type="hidden" name="imageUrls" value={url} />)}</div>;
}
