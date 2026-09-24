import "server-only";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export type Coordinates = { latitude: number; longitude: number };
export type GeocodeResult = Coordinates & {
  city: string;
  countryCode: string;
  displayName: string;
};

export interface MapProvider {
  geocode(address: string, countryCode?: string): Promise<GeocodeResult | null>;
  reverseGeocode(coordinates: Coordinates): Promise<GeocodeResult | null>;
  staticMap(coordinates: Coordinates, width?: number, height?: number): string;
}

class MockMapProvider implements MapProvider {
  private assertDevelopment() {
    if (env.NODE_ENV === "production") throw new Error("Mock maps are disabled in production; configure a map provider");
  }

  async geocode(address: string) {
    this.assertDevelopment();
    const normalized = address.toLowerCase();
    const city = normalized.includes("sfax")
      ? "Sfax"
      : normalized.includes("sousse")
        ? "Sousse"
        : normalized.includes("nabeul")
          ? "Nabeul"
          : "Tunis";
    const centers: Record<string, Coordinates> = {
      Tunis: { latitude: 36.8065, longitude: 10.1815 },
      Sfax: { latitude: 34.7406, longitude: 10.7603 },
      Sousse: { latitude: 35.8256, longitude: 10.636 },
      Nabeul: { latitude: 36.4561, longitude: 10.7376 },
    };
    return { ...centers[city], city, countryCode: "TN", displayName: `${address}, ${city}, Tunisia` };
  }

  async reverseGeocode() {
    this.assertDevelopment();
    return this.geocode("Tunis");
  }

  staticMap(coordinates: Coordinates) {
    this.assertDevelopment();
    const delta = 0.01;
    const bbox = [
      coordinates.longitude - delta,
      coordinates.latitude - delta,
      coordinates.longitude + delta,
      coordinates.latitude + delta,
    ].join("%2C");
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${coordinates.latitude}%2C${coordinates.longitude}`;
  }
}

class NominatimMapProvider implements MapProvider {
  private async request(params: URLSearchParams) {
    const url = new URL("/search", env.NOMINATIM_BASE_URL);
    params.set("format", "jsonv2");
    params.set("addressdetails", "1");
    params.set("limit", "1");
    const response = await fetch(url, {
      headers: { "User-Agent": "Taski/1.0 (security@taski.tn)", "Accept-Language": "en" },
      next: { revalidate: 86400 },
    });
    if (!response.ok) throw new Error(`Map provider returned ${response.status}`);
    return (await response.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
      address?: { city?: string; town?: string; country_code?: string };
    }>;
  }

  async geocode(address: string, countryCode = "tn") {
    const results = await this.request(new URLSearchParams({ q: address, countrycodes: countryCode }));
    const result = results[0];
    if (!result) return null;
    return {
      latitude: Number(result.lat),
      longitude: Number(result.lon),
      city: result.address?.city ?? result.address?.town ?? "",
      countryCode: result.address?.country_code?.toUpperCase() ?? countryCode.toUpperCase(),
      displayName: result.display_name,
    };
  }

  async reverseGeocode(coordinates: Coordinates) {
    const results = await this.request(
      new URLSearchParams({
        lat: String(coordinates.latitude),
        lon: String(coordinates.longitude),
        reverse: "1",
      }),
    );
    const result = results[0];
    if (!result) return null;
    return {
      latitude: Number(result.lat),
      longitude: Number(result.lon),
      city: result.address?.city ?? result.address?.town ?? "",
      countryCode: result.address?.country_code?.toUpperCase() ?? "TN",
      displayName: result.display_name,
    };
  }

  staticMap(coordinates: Coordinates) {
    const delta = 0.01;
    const bbox = `${coordinates.longitude - delta},${coordinates.latitude - delta},${coordinates.longitude + delta},${coordinates.latitude + delta}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${coordinates.latitude}%2C${coordinates.longitude}`;
  }
}

let provider: MapProvider | undefined;

export function maps(): MapProvider {
  if (!provider) {
    provider = env.MAP_PROVIDER === "nominatim" ? new NominatimMapProvider() : new MockMapProvider();
  }
  return provider;
}

export async function geocodeAddress(address: string) {
  try {
    return await maps().geocode(address, "tn");
  } catch (error) {
    logger.error("maps.geocode", error);
    if (env.NODE_ENV === "production") throw error;
    return null;
  }
}
