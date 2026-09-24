"use client";

import Image from "next/image";
import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { updatePortfolioAction } from "@/modules/providers/actions";

export function PortfolioManager({ initialUrls }: { initialUrls: string[] }) {
  const [urls, setUrls] = useState(initialUrls);
  const [uploading, setUploading] = useState(false);
  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files).slice(0, 8 - urls.length)) {
        const body = new FormData();
        body.append("file", file);
        body.append("scope", "providers");
        const response = await fetch("/api/uploads", { method: "POST", body });
        if (response.ok) { const result = (await response.json()) as { url: string }; setUrls((current) => [...current, result.url].slice(0, 8)); }
      }
    } finally { setUploading(false); }
  }
  return <form action={updatePortfolioAction} className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6"><h2 className="font-extrabold">Portfolio</h2><p className="mt-1 text-sm text-muted">Show customers the quality of your work.</p>{urls.map((url) => <input key={url} type="hidden" name="portfolioUrls" value={url} />)}<div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{urls.map((url) => <div key={url} className="group relative aspect-square overflow-hidden rounded-xl bg-[#eef2ef]"><Image src={url} alt="Portfolio" width={400} height={400} className="h-full w-full object-cover" /><button type="button" onClick={() => setUrls((current) => current.filter((item) => item !== url))} className="absolute end-2 top-2 rounded-lg bg-black/60 p-1.5 text-white opacity-0 transition group-hover:opacity-100" aria-label="Remove image"><Trash2 size={14} /></button></div>)}<label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line)] text-muted hover:border-[var(--brand)] hover:text-[var(--brand)]"><ImagePlus size={22} /><span className="mt-2 text-[10px] font-bold">{uploading ? "Uploading…" : "Add photos"}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => upload(event.target.files)} disabled={uploading || urls.length >= 8} /></label></div><Button type="submit" size="sm" className="mt-5" disabled={uploading}>Save portfolio</Button></form>;
}
