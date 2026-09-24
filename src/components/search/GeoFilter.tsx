"use client";

import { useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";

export function GeoFilter() {
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [loading, setLoading] = useState(false);
  function locate() {
    if (!navigator.geolocation) return;
    setLoading(true);
    navigator.geolocation.getCurrentPosition((position) => { setLatitude(String(position.coords.latitude)); setLongitude(String(position.coords.longitude)); setLoading(false); }, () => setLoading(false), { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
  }
  return <div className="flex flex-wrap items-center gap-2"><input type="hidden" name="latitude" value={latitude} /><input type="hidden" name="longitude" value={longitude} /><input type="hidden" name="distance" value={latitude ? "25" : ""} /><Button type="button" variant="secondary" size="sm" onClick={locate} disabled={loading}><LocateFixed size={14} />{loading ? "Locating…" : "Near me"}</Button>{latitude && <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand)]"><MapPin size={13} />25 km</span>}</div>;
}
