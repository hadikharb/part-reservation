"use client";

import { useState } from "react";
import { BellRing } from "lucide-react";

import { Button } from "@/components/ui/button";

function decodeKey(value: string) { const padding = "=".repeat((4 - (value.length % 4)) % 4); const raw = atob((value + padding).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...raw].map((character) => character.charCodeAt(0))); }

export function PushButton() {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  async function subscribe() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) { setState("error"); return; }
    setState("loading");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("permission");
      const registration = await navigator.serviceWorker.register("/sw.js");
      const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!key) throw new Error("missing-key");
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(key) });
      const response = await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(subscription) });
      if (!response.ok) throw new Error("subscribe");
      setState("done");
    } catch { setState("error"); }
  }
  return <Button type="button" variant="secondary" size="sm" onClick={subscribe} disabled={state === "loading" || state === "done"}><BellRing size={15} />{state === "done" ? "Enabled" : state === "error" ? "Unavailable" : state === "loading" ? "Enabling…" : "Enable alerts"}</Button>;
}
